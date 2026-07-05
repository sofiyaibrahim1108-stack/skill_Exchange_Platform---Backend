const requestQuery = {
    checkExisting: `
        SELECT * FROM connectionRequests
        WHERE ((senderId = ? AND receiverId = ?) OR (senderId = ? AND receiverId = ?))
        AND status IN ('pending', 'accepted')
    `,

    sendRequest: `
        INSERT INTO connectionRequests (senderId, receiverId, status)
        VALUES (?, ?, 'pending')
    `,

    getPendingRequests: `
        SELECT
            cr.id AS requestId,
            cr.senderId,
            u.userName AS name,
            u.profilePhoto,
            cr.createdAt
        FROM connectionRequests cr
        JOIN user u ON cr.senderId = u.userId
        WHERE cr.receiverId = ? AND cr.status = 'pending'
        ORDER BY cr.createdAt DESC
    `,

    acceptRequest: `
        UPDATE connectionRequests
        SET status = 'accepted'
        WHERE id = ? AND receiverId = ?
    `,

    ignoreRequest: `
        UPDATE connectionRequests
        SET status = 'ignored'
        WHERE id = ? AND receiverId = ?
    `,

    getAcceptedNotifications: `
        SELECT
            cr.id AS requestId,
            cr.receiverId,
            cr.status,
            u.userName AS name,
            u.profilePhoto
        FROM connectionRequests cr
        JOIN user u ON cr.receiverId = u.userId
        WHERE cr.senderId = ? AND cr.status IN ('accepted', 'ignored') AND cr.seenBySender = 0
    `,

    markNotificationSeen: `
        UPDATE connectionRequests
        SET seenBySender = 1
        WHERE id = ? AND senderId = ?
    `,

    // Accepted connections for a user — user could be either the original
    // sender or receiver of the request, so we figure out "the other person"
    // with a CASE expression and join their user info.
    // GROUP BY otherUserId collapses any duplicate accepted rows between the
    // same two people into a single connection card.
    getConnections: `
        SELECT
            sub.connectionId,
            sub.otherUserId,
            u.userName AS name,
            u.profilePhoto
        FROM (
            SELECT
                MAX(id) AS connectionId,
                CASE WHEN senderId = ? THEN receiverId ELSE senderId END AS otherUserId,
                MAX(createdAt) AS lastActivity
            FROM connectionRequests
            WHERE (senderId = ? OR receiverId = ?) AND status = 'accepted'
            GROUP BY otherUserId
        ) sub
        JOIN user u ON u.userId = sub.otherUserId
        ORDER BY sub.lastActivity DESC
    `
};

module.exports = requestQuery;