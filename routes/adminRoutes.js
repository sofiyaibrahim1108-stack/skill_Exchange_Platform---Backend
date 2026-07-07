const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/authMiddleware");
const isAdmin = require("../middleware/isAdmin");
const {
    getAllUsers,
    getUserProfile,
    setBlockedStatus,
    getAllRequests,
    getAllSessions,
    getAllReviews
} = require("../controllers/adminController");

router.get("/users", verifyToken, isAdmin, getAllUsers);
router.get("/users/:userId", verifyToken, isAdmin, getUserProfile);
router.put("/users/:userId/block", verifyToken, isAdmin, setBlockedStatus);
router.get("/requests", verifyToken, isAdmin, getAllRequests);
router.get("/sessions", verifyToken, isAdmin, getAllSessions);
router.get("/reviews", verifyToken, isAdmin, getAllReviews);

module.exports = router;