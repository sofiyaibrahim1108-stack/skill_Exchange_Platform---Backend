const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/authMiddleware");
const {updateProfile,getProfile} = require("../controllers/userController");
const upload = require("../middleware/multer");

router.put("/profile/update", verifyToken, upload.single("profilePhoto"), updateProfile);
router.get("/profile", verifyToken, getProfile);

module.exports = router;