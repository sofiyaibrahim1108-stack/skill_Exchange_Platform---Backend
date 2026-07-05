const Message = require("../models/Message");

// Sets up all Socket.IO chat event handling.
// Call this once from server.js: initChatSocket(io)
const initChatSocket = (io) => {
    io.on("connection", (socket) => {
        console.log("Socket connected:", socket.id);

        // Each user joins a room named after their own userId,
        // so we can send messages directly to them regardless of which
        // tab/device they're on.
        socket.on("join", (userId) => {
            socket.join(String(userId));
        });

        // sender emits: { senderId, receiverId, message, fileUrl, fileName, fileType }
        socket.on("sendMessage", async (data) => {
            try {
                const newMessage = new Message({
                    senderId: data.senderId,
                    receiverId: data.receiverId,
                    message: data.message || "",
                    fileUrl: data.fileUrl || null,
                    fileName: data.fileName || null,
                    fileType: data.fileType || null
                });

                const saved = await newMessage.save();

                // Send to both participants so all open tabs update in real time
                io.to(String(data.receiverId)).emit("receiveMessage", saved);
                io.to(String(data.senderId)).emit("receiveMessage", saved);

                // Separate lightweight event just for the unread badge — any
                // page the receiver has open (e.g. Connections.jsx) can listen
                // for this without needing to be inside the actual chat.
                io.to(String(data.receiverId)).emit("newMessageNotification", {
                    senderId: data.senderId
                });
            } catch (err) {
                console.error("Socket sendMessage error:", err);
            }
        });

        socket.on("disconnect", () => {
            console.log("Socket disconnected:", socket.id);
        });
    });
};

module.exports = initChatSocket;