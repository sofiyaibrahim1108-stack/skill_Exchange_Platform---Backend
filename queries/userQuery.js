const userQuery = {
    updateProfile: `
        UPDATE user
        SET
            bio = ?,
            profilePhoto = ?,
            skillsKnow = ?,
            skillsLearn = ?
        WHERE userId = ?
    `,

    getProfile: `
        SELECT
            userId AS id,
            userName AS name,
            email,
            role,
            bio,
            profilePhoto,
            skillsKnow,
            skillsLearn,
            averageRating,
            totalSwaps
        FROM user
        WHERE userId = ?
    `,
    getAllUsers: "SELECT userId, userName AS name, bio, profilePhoto, skillsKnow, skillsLearn, averageRating, totalSwaps FROM user WHERE userId != ?",

    getOtherUserProfile: "SELECT userId, userName as name, bio, profilePhoto, skillsKnow, skillsLearn, averageRating, totalSwaps FROM user WHERE userId = ?"

};

module.exports = userQuery;