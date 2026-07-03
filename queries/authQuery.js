const authQuery = {

    getUserByEmail: `
        SELECT *
        FROM user
        WHERE email = ?
    `,
    
    createUser: `
        INSERT INTO user
        (userName, email, password, role)
        VALUES (?, ?, ?, ?)
    `,

    loginUser: `
        SELECT *
        FROM user
        WHERE email = ?
    `

};

module.exports = authQuery;