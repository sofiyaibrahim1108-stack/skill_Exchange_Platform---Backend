const db = require("../config/db");
const requestQuery = require("../queries/requestQuery");

const sendRequest = (req, res) => {
    const senderId = req.user.id;
    const receiverId = req.params.receiverId;

    if (parseInt(receiverId) === senderId) {
        return res.status(400).json({ success: false, message: "You cannot send a request to yourself." });
    }

    db.query(requestQuery.checkExisting, [senderId, receiverId, receiverId, senderId], (err, existing) => {
        if (err) return res.status(500).json({ success: false, message: "Database Error" });

        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: "Request already sent." });
        }

        db.query(requestQuery.sendRequest, [senderId, receiverId], (error) => {
            if (error) return res.status(500).json({ success: false, message: "Database Error" });
            return res.status(200).json({ success: true, message: "Request sent successfully!" });
        });
    });
};

const getPendingRequests = (req, res) => {
    const userId = req.user.id;

    db.query(requestQuery.getPendingRequests, [userId], (err, results) => {
        if (err) return res.status(500).json({ success: false, message: "Database Error" });
        return res.status(200).json({ success: true, data: results });
    });
};

const acceptRequest = (req, res) => {
    const userId = req.user.id;
    const { requestId } = req.params;

    db.query(requestQuery.acceptRequest, [requestId, userId], (err, result) => {
        if (err) return res.status(500).json({ success: false, message: "Database Error" });
        if (result.affectedRows === 0) return res.status(404).json({ success: false, message: "Request not found" });
        return res.status(200).json({ success: true, message: "Request accepted!" });
    });
};

const ignoreRequest = (req, res) => {
    const userId = req.user.id;
    const { requestId } = req.params;

    db.query(requestQuery.ignoreRequest, [requestId, userId], (err, result) => {
        if (err) return res.status(500).json({ success: false, message: "Database Error" });
        if (result.affectedRows === 0) return res.status(404).json({ success: false, message: "Request not found" });
        return res.status(200).json({ success: true, message: "Request ignored." });
    });
};

// Notifications for the SENDER: "X accepted your request"
const getAcceptedNotifications = (req, res) => {
    const userId = req.user.id;

    db.query(requestQuery.getAcceptedNotifications, [userId], (err, results) => {
        if (err) return res.status(500).json({ success: false, message: "Database Error" });
        return res.status(200).json({ success: true, data: results });
    });
};

const markNotificationSeen = (req, res) => {
    const userId = req.user.id;
    const { requestId } = req.params;

    db.query(requestQuery.markNotificationSeen, [requestId, userId], (err, result) => {
        if (err) return res.status(500).json({ success: false, message: "Database Error" });
        return res.status(200).json({ success: true });
    });
};

// Returns every accepted connection the logged-in user is part of (as sender
// or receiver), along with the OTHER user's info so the frontend can show
// their name/photo and know who to schedule a session with.
const getConnections = (req, res) => {
    const userId = req.user.id;

    db.query(requestQuery.getConnections, [userId, userId, userId], (err, results) => {
        if (err) return res.status(500).json({ success: false, message: "Database Error" });
        return res.status(200).json({ success: true, data: results });
    });
};

module.exports = {
    sendRequest,
    getPendingRequests,
    acceptRequest,
    ignoreRequest,
    getAcceptedNotifications,
    markNotificationSeen,
    getConnections
};