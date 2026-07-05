const db = require("../config/db");
const sessionQuery = require("../queries/sessionQuery");

// role: "teach" (I teach the other person) or "learn" (I learn from them)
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

// Teacher uploads the video file for a session they are teaching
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

// Checks whether THIS session's video is unlocked for the learner —
// i.e. every earlier session (by date/time) in the same connection is completed.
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
            if (unlockErr) return res.status(500).json({ success: false, message: "Database Error" });

            db.query(sessionQuery.getProgress, [sessionId, userId], (progErr, progressResult) => {
                if (progErr) return res.status(500).json({ success: false, message: "Database Error" });

                return res.status(200).json({
                    success: true,
                    data: {
                        session,
                        unlocked,
                        progress: progressResult[0] || null
                    }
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
                db.query(sessionQuery.markSessionCompleted, [sessionId], (markErr) => {
                    if (markErr) console.error("Mark completed error:", markErr);
                });
            }

            return res.status(200).json({ success: true, completed: !!completed });
        }
    );
};

module.exports = {
    scheduleSession,
    getMySessions,
    uploadSessionVideo,
    getSessionDetail,
    updateProgress
};