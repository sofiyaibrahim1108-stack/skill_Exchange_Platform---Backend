const db = require("../config/db");
const userQuery = require("../queries/userQuery");

const updateProfile = (req, res) => {
    try {
        const { bio } = req.body;
        let { skillsKnow, skillsLearn } = req.body;
        const userId = req.user.id;

        // 1. SAFELY PARSE MULTIPART FORM ARRAYS
        // FormData sends arrays as stringified arrays (e.g., "[]" or "[{...}]")
        try {
            if (typeof skillsKnow === "string") {
                skillsKnow = JSON.parse(skillsKnow);
            }
            if (typeof skillsLearn === "string") {
                skillsLearn = JSON.parse(skillsLearn);
            }
        } catch (e) {
            console.error("❌ Failed to parse skill JSON structures:", e);
            return res.status(400).json({ success: false, message: "Invalid format for skills data." });
        }

        // 2. STRENGTHEN ARRAYS STRUCTURAL VALIDATION
        // Check if the arrays are missing or completely empty
        if (!bio || !Array.isArray(skillsKnow) || skillsKnow.length === 0 || !Array.isArray(skillsLearn) || skillsLearn.length === 0) {
            return res.status(400).json({ 
                success: false, 
                message: "All fields are required. Please add at least one skill to teach and one to learn." 
            });
        }

        // 3. RESOLVE FILE STORAGE LOCATION PATH
        let finalPhotoPath = "";
        if (req.file) {
            finalPhotoPath = `http://localhost:5000/uploads/${req.file.filename}`;
        } else if (req.body.profilePhoto) {
            finalPhotoPath = req.body.profilePhoto;
        }

        // 4. WRITE RE-STRINGIFIED RECORDS INTO SQL DATABASE
        db.query(
            userQuery.updateProfile,
            [
                bio,
                finalPhotoPath,
                JSON.stringify(skillsKnow), // Stored cleanly as serialized text arrays inside DB
                JSON.stringify(skillsLearn),
                userId
            ],
            (error, result) => {
                if (error) {
                    console.error("❌ MySQL Query Error:", error.message);
                    return res.status(500).json({ success: false, message: "Database Error" });
                }
                return res.status(200).json({ success: true, message: "Profile Updated Successfully" });
            }
        );
    } catch (error) {
        console.error("❌ Controller Crash:", error);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

const getProfile = (req, res) => {
    try {
        const userId = req.user.id;

        db.query(userQuery.getProfile, [userId], (error, result) => {
            if (error) {
                return res.status(500).json({ success: false, message: "Database Error" });
            }

            if (result.length === 0) {
                return res.status(404).json({ success: false, message: "Profile Not Found" });
            }

            const profileData = result[0];

            try {
                profileData.skillsKnow = typeof profileData.skillsKnow === "string" 
                    ? JSON.parse(profileData.skillsKnow) 
                    : (profileData.skillsKnow || []);
                
                profileData.skillsLearn = typeof profileData.skillsLearn === "string" 
                    ? JSON.parse(profileData.skillsLearn) 
                    : (profileData.skillsLearn || []);
            } catch (parseError) {
                console.error("JSON Parsing Error:", parseError);
            }

            return res.status(200).json({
                success: true,
                data: profileData 
            });
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

module.exports = {
    updateProfile,
    getProfile
};