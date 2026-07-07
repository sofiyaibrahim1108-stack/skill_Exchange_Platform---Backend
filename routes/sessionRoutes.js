const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/authMiddleware");
const { videoUpload } = require("../middleware/multer");
const {
    scheduleSession,
    getMySessions,
    uploadSessionVideo,
    getSessionDetail,
    updateProgress,
    submitReview,
    getReviewsForUser
} = require("../controllers/sessionController");

router.post("/schedule", verifyToken, scheduleSession);
router.get("/my-sessions", verifyToken, getMySessions);
router.get("/reviews/:userId", verifyToken, getReviewsForUser);
router.post("/:sessionId/upload-video", verifyToken, videoUpload.single("video"), uploadSessionVideo);
router.post("/:sessionId/review", verifyToken, submitReview);
router.get("/:sessionId", verifyToken, getSessionDetail);
router.post("/:sessionId/progress", verifyToken, updateProgress);

module.exports = router;