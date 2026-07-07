const sessionQuery = {
    scheduleSession: `
        INSERT INTO sessions (connectionId, teacherId, learnerId, skillName, sessionDate, sessionTime, status)
        VALUES (?, ?, ?, ?, ?, ?, 'scheduled')
    `,

    getMySessions: `
        SELECT
            s.id AS sessionId,
            s.connectionId,
            s.skillName,
            s.sessionDate,
            s.sessionTime,
            s.status,
            s.videoUrl,
            s.teacherId,
            s.learnerId,
            teacher.userName AS teacherName,
            learner.userName AS learnerName
        FROM sessions s
        JOIN user teacher ON s.teacherId = teacher.userId
        JOIN user learner ON s.learnerId = learner.userId
        WHERE s.teacherId = ? OR s.learnerId = ?
        ORDER BY s.connectionId ASC, s.sessionDate ASC, s.sessionTime ASC, s.id ASC
    `,

    uploadVideo: `
        UPDATE sessions
        SET videoUrl = ?
        WHERE id = ? AND teacherId = ?
    `,

    getSessionById: `
        SELECT * FROM sessions WHERE id = ?
    `,

    getSessionsInConnection: `
        SELECT id, status FROM sessions
        WHERE connectionId = ?
        ORDER BY sessionDate ASC, sessionTime ASC, id ASC
    `,

    getProgress: `
        SELECT * FROM sessionProgress
        WHERE sessionId = ? AND learnerId = ?
    `,

    upsertProgress: `
        INSERT INTO sessionProgress (sessionId, learnerId, watchedSeconds, videoDuration, completed)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            watchedSeconds = GREATEST(watchedSeconds, VALUES(watchedSeconds)),
            videoDuration = VALUES(videoDuration),
            completed = IF(completed = 1, 1, VALUES(completed))
    `,

    markSessionCompleted: `
        UPDATE sessions SET status = 'completed' WHERE id = ? AND status != 'completed'
    `,

    incrementSwapCounts: `
        UPDATE user SET totalSwaps = totalSwaps + 1 WHERE userId IN (?, ?)
    `,

    checkReviewExists: `
        SELECT * FROM sessionReviews WHERE sessionId = ?
    `,

    insertReview: `
        INSERT INTO sessionReviews (sessionId, teacherId, learnerId, rating, feedback)
        VALUES (?, ?, ?, ?, ?)
    `,

    
    recalculateTeacherRating: `
        UPDATE user
        SET averageRating = (SELECT ROUND(AVG(rating), 1) FROM sessionReviews WHERE teacherId = ?)
        WHERE userId = ?
    `,

    getReviewsForUser: `
        SELECT
            sr.id,
            sr.rating,
            sr.feedback,
            sr.createdAt,
            s.skillName,
            u.userName AS learnerName,
            u.profilePhoto AS learnerPhoto
        FROM sessionReviews sr
        JOIN sessions s ON sr.sessionId = s.id
        JOIN user u ON sr.learnerId = u.userId
        WHERE sr.teacherId = ?
        ORDER BY sr.createdAt DESC
    `
};

module.exports = sessionQuery;