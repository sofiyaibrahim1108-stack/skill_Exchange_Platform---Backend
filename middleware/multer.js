const multer = require("multer");
const path = require("path");

// ============================================================
// 1. PROFILE PHOTO UPLOAD — images only, 2MB max, uploads/
// ============================================================
const profileStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/");
    },
    filename: (req, file, cb) => {
        cb(null, `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`);
    }
});

const profileFileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (extname && mimetype) {
        return cb(null, true);
    } else {
        cb(new Error("Only images (jpeg, jpg, png, webp) are allowed!"));
    }
};

const profileUpload = multer({
    storage: profileStorage,
    limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
    fileFilter: profileFileFilter
});

// ============================================================
// 2. CHAT FILE UPLOAD — any file type, uploads/chatFiles/
// ============================================================
const chatStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/chatFiles");
    },
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1e9) + path.extname(file.originalname);
        cb(null, uniqueName);
    }
});

// No fileFilter — any file type is allowed in chat
const chatUpload = multer({ storage: chatStorage });

// ============================================================
// 3. SESSION VIDEO UPLOAD — video files only, 500MB max, uploads/sessionVideos/
// ============================================================
const videoStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/sessionVideos");
    },
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1e9) + path.extname(file.originalname);
        cb(null, uniqueName);
    }
});

const videoFileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith("video/")) {
        cb(null, true);
    } else {
        cb(new Error("Only video files are allowed"), false);
    }
};

const videoUpload = multer({
    storage: videoStorage,
    fileFilter: videoFileFilter,
    limits: { fileSize: 500 * 1024 * 1024 } // 500MB
});

module.exports = {
    profileUpload,
    chatUpload,
    videoUpload
};