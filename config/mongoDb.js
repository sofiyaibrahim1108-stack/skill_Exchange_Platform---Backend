const mongoose = require("mongoose");

const connectMongoDB = async () => {
    try {
        // Change the URI if you use MongoDB Atlas instead of local MongoDB
        await mongoose.connect(process.env.MONGODB_URL);
        console.log("MongoDB connected (chat database)");
    } catch (err) {
        console.error("MongoDB connection error:", err);
    }
};

module.exports = connectMongoDB;