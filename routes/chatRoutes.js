const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/authMiddleware");
const { chatUpload } = require("../middleware/multer");
const { getChatHistory, uploadChatFile, getUnreadCounts } = require("../controllers/chatController");

router.get("/history/:otherUserId", verifyToken, getChatHistory);
router.get("/unread-counts", verifyToken, getUnreadCounts);
router.post("/upload", verifyToken, chatUpload.single("chatFile"), uploadChatFile);

module.exports = router;