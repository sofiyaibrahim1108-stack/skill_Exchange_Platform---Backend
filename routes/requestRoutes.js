const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/authMiddleware");
const {
    sendRequest,
    getPendingRequests,
    acceptRequest,
    ignoreRequest,
    getAcceptedNotifications,
    markNotificationSeen,
    getConnections
} = require("../controllers/requestController");

router.post("/send/:receiverId", verifyToken, sendRequest);
router.get("/pending", verifyToken, getPendingRequests);
router.get("/connections", verifyToken, getConnections); // must come before /:requestId routes
router.put("/:requestId/accept", verifyToken, acceptRequest);
router.put("/:requestId/ignore", verifyToken, ignoreRequest);
router.get("/accepted-notifications", verifyToken, getAcceptedNotifications);
router.put("/:requestId/seen", verifyToken, markNotificationSeen);

module.exports = router;