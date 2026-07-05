const Message = require("../models/Message");

// Get full chat history between the logged-in user and another user
const getChatHistory = async (req, res) => {
    try {
        const userId = req.user.id;
        const otherUserId = parseInt(req.params.otherUserId);

        const messages = await Message.find({
            $or: [
                { senderId: userId, receiverId: otherUserId },
                { senderId: otherUserId, receiverId: userId }
            ]
        }).sort({ createdAt: 1 }); // oldest first

        // Opening this chat means the user has now seen every message the
        // OTHER person sent them — mark those as read so the unread badge
        // for this conversation clears.
        await Message.updateMany(
            { senderId: otherUserId, receiverId: userId, read: false },
            { $set: { read: true } }
        );

        return res.status(200).json({ success: true, data: messages });
    } catch (err) {
        console.error("Chat history error:", err);
        return res.status(500).json({ success: false, message: "Could not load chat history" });
    }
};

// Returns unread message counts grouped by conversation partner, e.g.
// [{ otherUserId: 7, count: 3 }, { otherUserId: 12, count: 1 }]
// Used to show WhatsApp-style badges next to each connection/chat.
const getUnreadCounts = async (req, res) => {
    try {
        const userId = req.user.id;

        const counts = await Message.aggregate([
            { $match: { receiverId: userId, read: false } },
            { $group: { _id: "$senderId", count: { $sum: 1 } } }
        ]);

        const data = counts.map((c) => ({ otherUserId: c._id, count: c.count }));
        return res.status(200).json({ success: true, data });
    } catch (err) {
        console.error("Unread counts error:", err);
        return res.status(500).json({ success: false, message: "Could not load unread counts" });
    }
};

// Handles a file upload from the chat window and returns the file's URL.
// The actual chat message (with this fileUrl) gets sent separately via Socket.IO.
const uploadChatFile = (req, res) => {
    if (!req.file) {
        return res.status(400).json({ success: false, message: "No file uploaded" });
    }

    const fileUrl = `http://localhost:5000/uploads/chatFiles/${req.file.filename}`;

    // Simple file type classification for showing the right preview in the UI
    const mime = req.file.mimetype;
    let fileType = "other";
    if (mime.startsWith("image/")) fileType = "image";
    else if (mime === "application/pdf") fileType = "pdf";
    else if (mime.includes("word") || mime.includes("document")) fileType = "doc";

    return res.status(200).json({
        success: true,
        fileUrl,
        fileName: req.file.originalname,
        fileType
    });
};

module.exports = {
    getChatHistory,
    uploadChatFile,
    getUnreadCounts
};