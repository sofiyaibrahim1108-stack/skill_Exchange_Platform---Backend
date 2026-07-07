const db = require("../config/db");
const adminQuery = require("../queries/adminQuery");

const safeParse = (data) => {
    try {
        return typeof data === "string" ? JSON.parse(data) : (Array.isArray(data) ? data : []);
    } catch (e) {
        return [];
    }
};

// ---- User Management ----

const getAllUsers = (req, res) => {
    db.query(adminQuery.getAllUsers, [], (err, results) => {
        if (err) {
            console.error("getAllUsers error:", err);
            return res.status(500).json({ success: false, message: "Database Error" });
        }
        return res.status(200).json({ success: true, data: results });
    });
};

const getUserProfile = (req, res) => {
    const { userId } = req.params;

    db.query(adminQuery.getUserProfile, [userId], (err, results) => {
        if (err || results.length === 0) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        const profile = results[0];
        profile.skillsKnow = safeParse(profile.skillsKnow);
        profile.skillsLearn = safeParse(profile.skillsLearn);
        return res.status(200).json({ success: true, data: profile });
    });
};

// Body: { isBlocked: true | false }
const setBlockedStatus = (req, res) => {
    const { userId } = req.params;
    const { isBlocked } = req.body;

    db.query(adminQuery.setBlockedStatus, [isBlocked ? 1 : 0, userId], (err, result) => {
        if (err) return res.status(500).json({ success: false, message: "Database Error" });
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        return res.status(200).json({
            success: true,
            message: isBlocked ? "User blocked" : "User unblocked"
        });
    });
};

// ---- Learning Request Management ----

const getAllRequests = (req, res) => {
    db.query(adminQuery.getAllRequests, [], (err, results) => {
        if (err) {
            console.error("getAllRequests error:", err);
            return res.status(500).json({ success: false, message: "Database Error" });
        }
        return res.status(200).json({ success: true, data: results });
    });
};

// ---- Session Management ----

const getAllSessions = (req, res) => {
    db.query(adminQuery.getAllSessions, [], (err, results) => {
        if (err) {
            console.error("getAllSessions error:", err);
            return res.status(500).json({ success: false, message: "Database Error" });
        }
        return res.status(200).json({ success: true, data: results });
    });
};

// ---- Rating & Feedback ----

const getAllReviews = (req, res) => {
    db.query(adminQuery.getAllReviews, [], (err, results) => {
        if (err) {
            console.error("getAllReviews error:", err);
            return res.status(500).json({ success: false, message: "Database Error" });
        }
        return res.status(200).json({ success: true, data: results });
    });
};

module.exports = {
    getAllUsers,
    getUserProfile,
    setBlockedStatus,
    getAllRequests,
    getAllSessions,
    getAllReviews
};