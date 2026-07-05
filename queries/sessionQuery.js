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

    // All sessions in the same connection, ordered — used to figure out
    // whether this session's video should be unlocked yet.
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
        UPDATE sessions SET status = 'completed' WHERE id = ?
    `
};

module.exports = sessionQuery;