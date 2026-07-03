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
            skillsLearn
        FROM user
        WHERE userId = ?
    `

};

module.exports = userQuery;