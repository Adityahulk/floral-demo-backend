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

    // Inactive user check
    if (!user.active) {
        return res.status(403).json({ message: "Your account has been deactivated. Contact support.", success: false });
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

// 👤 getMe — Logged-in user ki info
export const getMe = asyncHandler(async (req, res) => {
    return res.status(200).json({ success: true, user: req.user });
});

// ──────────────────────────────────────────────────────────────────────────────
// USER: Update own profile (name, contactNumber, password)
// ──────────────────────────────────────────────────────────────────────────────
export const updateProfile = asyncHandler(async (req, res) => {
    const { name, contactNumber, password } = req.body;

    const user = await Auth.findById(req.user._id);

    if (name?.trim())          user.name          = name.trim();
    if (contactNumber?.trim()) user.contactNumber = contactNumber.trim();
    if (password?.trim()) {
        if (password.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters", success: false });
        }
        user.password = password; // pre-save hook se auto-hash hoga
    }

    await user.save();

    return res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        user: { _id: user._id, name: user.name, email: user.email, contactNumber: user.contactNumber },
    });
});

// ──────────────────────────────────────────────────────────────────────────────
// ADMIN: Get all users (with pagination + filter by active status)
// ──────────────────────────────────────────────────────────────────────────────
export const getAllUsers = asyncHandler(async (req, res) => {
    const { active, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (active !== undefined) filter.active = active === "true";

    const users = await Auth.find(filter)
        .select("-password")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit));

    const total = await Auth.countDocuments(filter);

    return res.status(200).json({ success: true, total, page: Number(page), users });
});

// ──────────────────────────────────────────────────────────────────────────────
// ADMIN: Update any user (name, email, contactNumber, role)
// ──────────────────────────────────────────────────────────────────────────────
export const updateUserByAdmin = asyncHandler(async (req, res) => {
    const { name, email, contactNumber, role } = req.body;

    const user = await Auth.findById(req.params.id);
    if (!user) {
        return res.status(404).json({ message: "User not found", success: false });
    }

    if (name?.trim())          user.name          = name.trim();
    if (contactNumber?.trim()) user.contactNumber = contactNumber.trim();
    if (role && ["user", "admin"].includes(role)) user.role = role;

    if (email?.trim()) {
        const emailTaken = await Auth.findOne({ email: email.trim(), _id: { $ne: user._id } });
        if (emailTaken) {
            return res.status(400).json({ message: "Email already in use", success: false });
        }
        user.email = email.trim();
    }

    await user.save();

    return res.status(200).json({
        success: true,
        message: "User updated successfully",
        user: { _id: user._id, name: user.name, email: user.email, contactNumber: user.contactNumber, role: user.role, active: user.active },
    });
});

// ──────────────────────────────────────────────────────────────────────────────
// ADMIN: Toggle user active/inactive
// ──────────────────────────────────────────────────────────────────────────────
export const toggleUserActive = asyncHandler(async (req, res) => {
    const user = await Auth.findById(req.params.id);
    if (!user) {
        return res.status(404).json({ message: "User not found", success: false });
    }

    // Admin khud ko deactivate na kar sake
    if (user._id.toString() === req.user._id.toString()) {
        return res.status(400).json({ message: "You cannot deactivate your own account", success: false });
    }

    user.active = !user.active;
    await user.save();

    return res.status(200).json({
        success: true,
        message: `User ${user.active ? "activated" : "deactivated"} successfully`,
        user: { _id: user._id, name: user.name, email: user.email, active: user.active },
    });
});