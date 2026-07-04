const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/authMiddleware");
const { updateProfile, getProfile, getSkillMatches, searchSkillLearn, getOtherUserProfile } = require("../controllers/userController");
const upload = require("../middleware/multer");

router.put("/profile/update", verifyToken, upload.single("profilePhoto"), updateProfile);
router.get("/profile", verifyToken, getProfile);
router.get("/profile/:id", verifyToken, getOtherUserProfile);
router.get("/matches", verifyToken, getSkillMatches);
router.get("/search", verifyToken, searchSkillLearn);

module.exports = router;