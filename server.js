const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();
const PORT = process.env.PORT || 5000;

const http = require("http");
const { Server } = require("socket.io");

require("./config/db");
const connectMongoDB = require("./config/mongoDB");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Connect to MongoDB (used for chat messages)
connectMongoDB();

// Routes
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const requestRoutes = require("./routes/requestRoutes");
const sessionRoutes = require("./routes/sessionRoutes");
const chatRoutes = require("./routes/chatRoutes");
const adminRoutes = require("./routes/adminRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/admin", adminRoutes);

// ---- Wrap express app with an HTTP server so Socket.IO can attach to it ----
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "http://localhost:5173", // your Vite frontend URL
        methods: ["GET", "POST"]
    }
});

const initChatSocket = require("./sockets/chatSocket");
initChatSocket(io);

// ---- Start the server using server.listen (NOT app.listen) ----
server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});