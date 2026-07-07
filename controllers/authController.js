const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const db = require("../config/db");
const authQuery = require("../queries/authQuery");

// register
const register = async (req, res) => {

    try {

        const {
            name, 
            email,
            password,
            confirmPassword,
            role
        } = req.body;

        // Validation
        if (!name || !email || !password || !confirmPassword || !role) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        // Password Match
        if (password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Passwords do not match"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // Check Email
        db.query(authQuery.getUserByEmail, [email], (error, result) => {

            if (error) {
                console.error("❌ Email check SQL error:", error);
                return res.status(500).json({
                    success: false,
                    message: "Database Error"
                });
            }

            if (result && result.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: "Email already exists"
                });
            }

            db.query(
                authQuery.createUser,
                [name, email, hashedPassword, role],
                (insertError, insertResult) => {

                    if (insertError) {
                        console.error("❌ User insert SQL error:", insertError);
                        return res.status(500).json({
                            success: false,
                            message: "Registration Failed"
                        });
                    }

                    return res.status(201).json({
                        success: true,
                        message: "User Registered Successfully"
                    });

                }
            );

        });

    } catch (error) {
        console.error(" Try-Catch block exception:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }

};

// login
const login = (req, res) => {

    try {

        const { email, password } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and Password are required"
            });
        }

        db.query(authQuery.loginUser, [email], async (error, result) => {

            if (error) {
                return res.status(500).json({
                    success: false,
                    message: "Database Error"
                });
            }

            if (!result || result.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "User not found"
                });
            }

            const user = result[0];

            if (user.isBlocked) {
                return res.status(403).json({
                    success: false,
                    message: "Your account has been blocked by the admin. Contact support for help."
                });
            }

            // Compare Password
            const isMatch = await bcrypt.compare(password, user.password);

            if (!isMatch) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid Password"
                });
            }

            const token = jwt.sign(
                {
                    id: user.userId,
                    role: user.role
                },
                process.env.JWT_SECRET,
                {
                    expiresIn: "1d"
                }
            );

            return res.status(200).json({
                success: true,
                message: "Login Successful",
                token,
                user: {
                    id: user.userId,
                    name: user.userName,
                    email: user.email,
                    role: user.role
                }
            });

        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }

};

module.exports = {
    register,
    login
};