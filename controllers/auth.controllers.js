import { asyncHandler } from "../middlewares/asyncHandler.js";
import Auth from "../models/auth.model.js";

// 📝 Register — Naya user banana
export const registerUser = asyncHandler(async (req, res) => {
    const { name, email, password, contactNumber } = req.body;

    try {
        // Validation
        if (!name?.trim() || !email?.trim() || !password?.trim() || !contactNumber?.trim()) {
            return res.status(400).json({ message: "All fields are required", success: false });
        }

        // Duplicate check
        const userExists = await Auth.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: "A user with this email already exists", success: false });
        }

        // User create karo (password Model ke pre-save hook mein auto-hash ho jaayega)
        const user = await Auth.create({ name, email, password, contactNumber });

        return res.status(201).json({
            message: "User successfully registered",
            success: true,
            user: { _id: user._id, name: user.name, email: user.email }, // password kabhi return mat karo
        });
    }
    catch (error) {
        console.error("Error in registerUser:", error);
        return res.status(500).json({ message: "Server error: " + error.message, success: false });
    }
});

// 🔑 Login — Token return karega
export const loginUser = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    // Validation
    if (!email?.trim() || !password?.trim()) {
        return res.status(400).json({ message: "Email and password are required", success: false });
    }

    // User dhundo
    const user = await Auth.findOne({ email });
    if (!user) {
        return res.status(404).json({ message: "User not found", success: false });
    }

    // Password check karo
    const isPasswordValid = await user.isPasswordCorrect(password);
    if (!isPasswordValid) {
        return res.status(401).json({ message: "Password is incorrect", success: false });
    }

    // JWT Token generate karo
    const token = user.generateToken();

    return res.status(200).json({
        message: "Login successful",
        success: true,
        role: user.role, // 🛠️ Frontend ko user role bhi pata hona chahiye (admin/user)
        token, // 🎟️ Frontend ko ye token save karna hai (localStorage ya cookie mein)
        user: { _id: user._id, name: user.name, email: user.email },
    });
});

// 👤 getMe — Logged-in user ki info (protected route example)
export const getMe = asyncHandler(async (req, res) => {
    // req.user → protect middleware ne already set kar diya hai
    return res.status(200).json({ success: true, user: req.user });
});