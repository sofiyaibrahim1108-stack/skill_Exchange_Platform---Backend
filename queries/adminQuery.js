const adminQuery = {
    // ---- User Management ----
    getAllUsers: `
        SELECT
            userId,
            userName AS name,
            email,
            role,
            profilePhoto,
            totalSwaps,
            averageRating,
            isBlocked
        FROM user
        WHERE role != 'admin'
        ORDER BY userId DESC
    `,

    getUserProfile: `
        SELECT
            userId,
            userName AS name,
            email,
            role,
            bio,
            profilePhoto,
            skillsKnow,
            skillsLearn,
            totalSwaps,
            averageRating,
            isBlocked
        FROM user
        WHERE userId = ?
    `,

    setBlockedStatus: `
        UPDATE user SET isBlocked = ? WHERE userId = ?
    `,

    // ---- Learning Request Management ----
    getAllRequests: `
        SELECT
            cr.id AS requestId,
            cr.status,
            cr.createdAt,
            sender.userName AS senderName,
            receiver.userName AS receiverName
        FROM connectionRequests cr
        JOIN user sender ON cr.senderId = sender.userId
        JOIN user receiver ON cr.receiverId = receiver.userId
        ORDER BY cr.createdAt DESC
    `,

    // ---- Session Management ----
    getAllSessions: `
        SELECT
            s.id AS sessionId,
            s.skillName,
            s.sessionDate,
            s.sessionTime,
            s.status,
            teacher.userName AS teacherName,
            learner.userName AS learnerName
        FROM sessions s
        JOIN user teacher ON s.teacherId = teacher.userId
        JOIN user learner ON s.learnerId = learner.userId
        ORDER BY s.sessionDate DESC, s.sessionTime DESC
    `,

    // ---- Rating & Feedback ----
    getAllReviews: `
        SELECT
            sr.id,
            sr.rating,
            sr.feedback,
            sr.createdAt,
            s.skillName,
            teacher.userName AS teacherName,
            learner.userName AS learnerName
        FROM sessionReviews sr
        JOIN sessions s ON sr.sessionId = s.id
        JOIN user teacher ON sr.teacherId = teacher.userId
        JOIN user learner ON sr.learnerId = learner.userId
        ORDER BY sr.createdAt DESC
    `
};

module.exports = adminQuery;