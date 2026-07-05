const db = require("../config/db");
const userQuery = require("../queries/userQuery");

// Utility to safely parse JSON from DB
const safeParse = (data) => {
    try {
        return typeof data === "string" ? JSON.parse(data) : (Array.isArray(data) ? data : []);
    } catch (e) {
        return [];
    }
};

// Simple, clean comparison: lowercase + trim.
// Relies on skill names being entered consistently (via the frontend
// skill autocomplete/dropdown), so no synonym/normalization logic needed here.
const skillsMatch = (a, b) => {
    const normA = (a || "").toLowerCase().trim();
    const normB = (b || "").toLowerCase().trim();
    if (!normA || !normB) return false;
    return normA === normB;
};

const updateProfile = (req, res) => {
    try {
        const { bio } = req.body;
        let { skillsKnow, skillsLearn } = req.body;
        const userId = req.user.id;

        // Parse skills if they come as strings
        skillsKnow = safeParse(skillsKnow);
        skillsLearn = safeParse(skillsLearn);

        if (!bio || skillsKnow.length === 0 || skillsLearn.length === 0) {
            return res.status(400).json({ 
                success: false, 
                message: "All fields are required. Please add at least one skill to teach and one to learn." 
            });
        }

        let finalPhotoPath = req.file ? `http://localhost:5000/uploads/${req.file.filename}` : req.body.profilePhoto;

        db.query(userQuery.updateProfile, [
            bio,
            finalPhotoPath,
            JSON.stringify(skillsKnow),
            JSON.stringify(skillsLearn),
            userId
        ], (error) => {
            if (error) return res.status(500).json({ success: false, message: "Database Error" });
            return res.status(200).json({ success: true, message: "Profile Updated Successfully" });
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

const getProfile = (req, res) => {
    const userId = req.user.id;
    db.query(userQuery.getProfile, [userId], (error, result) => {
        if (error || result.length === 0) return res.status(500).json({ success: false });

        const profileData = result[0];
        profileData.skillsKnow = safeParse(profileData.skillsKnow);
        profileData.skillsLearn = safeParse(profileData.skillsLearn);

        return res.status(200).json({ success: true, data: profileData });
    });
};

const getOtherUserProfile = (req, res) => {
    const targetUserId = req.params.id;

    db.query(userQuery.getOtherUserProfile, [targetUserId], (err, result) => {
        if (err || result.length === 0) return res.status(404).json({ success: false });
        
        const user = result[0];
        user.skillsKnow = safeParse(user.skillsKnow);
        user.skillsLearn = safeParse(user.skillsLearn);

        res.json({ success: true, data: user });
    });
};

const getSkillMatches = (req, res) => {
    const userId = req.user.id;

    // 1. Get my profile first
    db.query(userQuery.getProfile, [userId], (err, userResult) => {
        if (err || userResult.length === 0) return res.status(404).json({ success: false });

        const myKnow = safeParse(userResult[0].skillsKnow); 
        const myLearn = safeParse(userResult[0].skillsLearn);

        // 2. Now get all OTHER users
        db.query(userQuery.getAllUsers, [userId], (err, allUsers) => {
            if (err) return res.status(500).json({ success: false });

            // Inga dhaan 'allUsers' available!
            const matches = allUsers.filter(user => {
                const theirKnow = safeParse(user.skillsKnow);
                const theirLearn = safeParse(user.skillsLearn);

                // Teaching logic: My 'Know' vs Their 'Learn'
                const canTeachThem = theirLearn.some(learnSkill => {
                    const learnVal = typeof learnSkill === 'string' ? learnSkill : (learnSkill.name || "");
                    return myKnow.some(k => skillsMatch(k.name, learnVal));
                });
                
                // Learning logic: Their 'Know' vs My 'Learn'
                const canLearnFromThem = theirKnow.some(knowSkill => {
                    const knowVal = knowSkill.name || "";
                    return myLearn.some(l => skillsMatch(knowVal, l));
                });

                return canTeachThem && canLearnFromThem;
            });
            
            return res.json({ success: true, data: matches });
        });
    });
};


const searchSkillLearn = (req, res) => {
    const userId = req.user.id;
    const skillName = (req.query.skill || "").toLowerCase().trim();

    db.query(userQuery.getAllUsers, [userId], (err, allUsers) => {
        if (err) return res.status(500).json({ success: false });

        console.log("SEARCH DEBUG — searching for:", JSON.stringify(skillName));
        console.log("SEARCH DEBUG — allUsers count:", allUsers.length);

        const results = allUsers.filter(user => {
            const knowSkills = safeParse(user.skillsKnow);
            console.log("SEARCH DEBUG — user:", user.userName, "skillsKnow:", knowSkills);
            return knowSkills.some(s => {
                const skillVal = (typeof s === 'string' ? s : (s.name || "")).toLowerCase();
                return skillVal.includes(skillName);
            });
        });

        console.log("SEARCH DEBUG — matched count:", results.length);
        res.json({ success: true, data: results });
    });
};

module.exports = {
    updateProfile,
    getProfile,
    getSkillMatches,
    searchSkillLearn,
    getOtherUserProfile
};