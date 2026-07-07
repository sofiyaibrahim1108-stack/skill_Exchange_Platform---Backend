const db = require("../config/db");
const sessionQuery = require("../queries/sessionQuery");

// role: "teach" or "learn" 
const scheduleSession = (req, res) => {
    const userId = req.user.id;
    const { connectionId, otherUserId, role, skillName, sessionDate, sessionTime } = req.body;

    if (!connectionId || !otherUserId || !role || !skillName || !sessionDate || !sessionTime) {
        return res.status(400).json({ success: false, message: "All fields are required." });
    }

    const teacherId = role === "teach" ? userId : otherUserId;
    const learnerId = role === "teach" ? otherUserId : userId;

    db.query(
        sessionQuery.scheduleSession,
        [connectionId, teacherId, learnerId, skillName, sessionDate, sessionTime],
        (err) => {
            if (err) return res.status(500).json({ success: false, message: "Database Error" });
            return res.status(200).json({ success: true, message: "Session scheduled successfully!" });
        }
    );
};

const getMySessions = (req, res) => {
    const userId = req.user.id;

    db.query(sessionQuery.getMySessions, [userId, userId], (err, results) => {
        if (err) return res.status(500).json({ success: false, message: "Database Error" });
        return res.status(200).json({ success: true, data: results });
    });
};

const uploadSessionVideo = (req, res) => {
    const teacherId = req.user.id;
    const { sessionId } = req.params;

    if (!req.file) {
        return res.status(400).json({ success: false, message: "No video file uploaded" });
    }

    const videoUrl = `http://localhost:5000/uploads/sessionVideos/${req.file.filename}`;

    db.query(sessionQuery.uploadVideo, [videoUrl, sessionId, teacherId], (err, result) => {
        if (err) return res.status(500).json({ success: false, message: "Database Error" });
        if (result.affectedRows === 0) {
            return res.status(403).json({ success: false, message: "You are not the teacher for this session." });
        }
        return res.status(200).json({ success: true, message: "Video uploaded successfully!", videoUrl });
    });
};

const checkSessionUnlocked = (sessionId, connectionId, callback) => {
    db.query(sessionQuery.getSessionsInConnection, [connectionId], (err, allSessions) => {
        if (err) return callback(err, false);

        const currentIndex = allSessions.findIndex((s) => s.id === parseInt(sessionId));
        if (currentIndex === -1) return callback(null, false);

        // All sessions before this one (in order) must already be completed
        const earlierSessions = allSessions.slice(0, currentIndex);
        const allEarlierCompleted = earlierSessions.every((s) => s.status === "completed");

        callback(null, allEarlierCompleted);
    });
};

// Returns session details + unlock status + learner's progress (if any)
const getSessionDetail = (req, res) => {
    const userId = req.user.id;
    const { sessionId } = req.params;

    db.query(sessionQuery.getSessionById, [sessionId], (err, sessionResult) => {
        if (err || sessionResult.length === 0) {
            return res.status(404).json({ success: false, message: "Session not found" });
        }
        const session = sessionResult[0];

        checkSessionUnlocked(sessionId, session.connectionId, (unlockErr, unlocked) => {
            if (unlockErr) {
                console.error("checkSessionUnlocked error:", unlockErr);
                return res.status(500).json({ success: false, message: "Database Error" });
            }

            db.query(sessionQuery.getProgress, [sessionId, userId], (progErr, progressResult) => {
                if (progErr) {
                    console.error("getProgress error:", progErr);
                    return res.status(500).json({ success: false, message: "Database Error" });
                }

                db.query(sessionQuery.checkReviewExists, [sessionId], (reviewErr, reviewResult) => {
                    if (reviewErr) {
                        console.error("checkReviewExists error:", reviewErr);
                        return res.status(500).json({ success: false, message: "Database Error" });
                    }

                    return res.status(200).json({
                        success: true,
                        data: {
                            session,
                            unlocked,
                            progress: progressResult[0] || null,
                            hasReview: reviewResult.length > 0
                        }
                    });
                });
            });
        });
    });
};

// Learner reports their watch progress (called periodically from the video player)
const updateProgress = (req, res) => {
    const learnerId = req.user.id;
    const { sessionId } = req.params;
    const { watchedSeconds, videoDuration } = req.body;

    if (watchedSeconds == null || videoDuration == null) {
        return res.status(400).json({ success: false, message: "watchedSeconds and videoDuration are required" });
    }

    const completed = videoDuration > 0 && watchedSeconds / videoDuration >= 0.9 ? 1 : 0;

    db.query(
        sessionQuery.upsertProgress,
        [sessionId, learnerId, watchedSeconds, videoDuration, completed],
        (err) => {
            if (err) return res.status(500).json({ success: false, message: "Database Error" });

            if (completed) {
                db.query(sessionQuery.markSessionCompleted, [sessionId], (markErr, result) => {
                    if (markErr) {
                        console.error("Mark completed error:", markErr);
                        return;
                    }
                    // affectedRows > 0 only the FIRST time this session flips to
                    // 'completed' (the query is guarded with status != 'completed').
                    // Use that to award swap credit to both people exactly once.
                    if (result.affectedRows > 0) {
                        db.query(sessionQuery.getSessionById, [sessionId], (sessErr, sessRows) => {
                            if (sessErr || sessRows.length === 0) return;
                            const sess = sessRows[0];
                            db.query(
                                sessionQuery.incrementSwapCounts,
                                [sess.teacherId, sess.learnerId],
                                (swapErr) => {
                                    if (swapErr) console.error("Increment swap count error:", swapErr);
                                }
                            );
                        });
                    }
                });
            }

            return res.status(200).json({ success: true, completed: !!completed });
        }
    );
};

// Learner submits a rating + feedback for a completed session. Only the
// learner of that specific session can review it, only once it's completed,
// and only once (DB has a UNIQUE constraint on sessionId as a backstop).
const submitReview = (req, res) => {
    const learnerId = req.user.id;
    const { sessionId } = req.params;
    const { rating, feedback } = req.body;

    const ratingNum = Number(rating);
    if (!ratingNum || ratingNum < 1 || ratingNum > 5) {
        return res.status(400).json({ success: false, message: "Rating must be between 1 and 5" });
    }

    db.query(sessionQuery.getSessionById, [sessionId], (err, rows) => {
        if (err || rows.length === 0) {
            return res.status(404).json({ success: false, message: "Session not found" });
        }
        const session = rows[0];

        if (session.learnerId !== learnerId) {
            return res.status(403).json({ success: false, message: "Only the learner can review this session" });
        }
        if (session.status !== "completed") {
            return res.status(400).json({ success: false, message: "Finish watching the session before reviewing it" });
        }

        db.query(
            sessionQuery.insertReview,
            [sessionId, session.teacherId, learnerId, ratingNum, feedback || ""],
            (insertErr) => {
                if (insertErr) {
                    if (insertErr.code === "ER_DUP_ENTRY") {
                        return res.status(400).json({ success: false, message: "You already reviewed this session" });
                    }
                    console.error("Insert review error:", insertErr);
                    return res.status(500).json({ success: false, message: "Database Error" });
                }

                // Recalculate the teacher's overall average from every review
                // they've received, so the profile stays accurate.
                db.query(
                    sessionQuery.recalculateTeacherRating,
                    [session.teacherId, session.teacherId],
                    (calcErr) => {
                        if (calcErr) console.error("Recalculate rating error:", calcErr);
                        return res.status(200).json({ success: true, message: "Review submitted!" });
                    }
                );
            }
        );
    });
};

// All reviews a given user has received as a teacher — used to render the
// feedback list on their profile.
const getReviewsForUser = (req, res) => {
    const { userId } = req.params;

    db.query(sessionQuery.getReviewsForUser, [userId], (err, results) => {
        if (err) return res.status(500).json({ success: false, message: "Database Error" });
        return res.status(200).json({ success: true, data: results });
    });
};

module.exports = {
    scheduleSession,
    getMySessions,
    uploadSessionVideo,
    getSessionDetail,
    updateProgress,
    submitReview,
    getReviewsForUser
};