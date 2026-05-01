import { asyncHandler } from "../middlewares/asyncHandler.js";
import Auth from "../models/auth.model.js";
import Order from "../models/order.model.js";
import cloudinary from "../config/cloudinary.js";

const uploadToCloudinary = (buffer) =>
    new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { folder: "floral-studio/profiles" },
            (error, result) => (error ? reject(error) : resolve(result))
        );
        stream.end(buffer);
    });

const getOrderStats = async (userId) => {
    const [stats] = await Order.aggregate([
        { $match: { user: userId, status: { $ne: "cancelled" } } },
        { $group: { _id: null, totalOrders: { $sum: 1 }, totalSpent: { $sum: "$totalAmount" } } },
    ]);
    return { totalOrders: stats?.totalOrders || 0, totalSpent: stats?.totalSpent || 0 };
};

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

// 👤 getMe — Logged-in user ki info + order stats
export const getMe = asyncHandler(async (req, res) => {
    const stats = await getOrderStats(req.user._id);
    return res.status(200).json({ success: true, user: req.user, ...stats });
});

// ──────────────────────────────────────────────────────────────────────────────
// USER: Update own profile (name, contactNumber, password, profileImage)
// Content-Type: multipart/form-data (image field optional)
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
        user.password = password;
    }

    if (req.file) {
        const result = await uploadToCloudinary(req.file.buffer);
        user.profileImage = result.secure_url;
    }

    await user.save();

    const stats = await getOrderStats(user._id);

    return res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        user: {
            _id: user._id,
            name: user.name,
            email: user.email,
            contactNumber: user.contactNumber,
            profileImage: user.profileImage,
            role: user.role,
            active: user.active,
        },
        ...stats,
    });
});

// ──────────────────────────────────────────────────────────────────────────────
// ADMIN: Get all users with order stats (pagination + active filter)
// ──────────────────────────────────────────────────────────────────────────────
export const getAllUsers = asyncHandler(async (req, res) => {
    const { active, page = 1, limit = 20 } = req.query;

    const matchStage = {};
    if (active !== undefined) matchStage.active = active === "true";

    const skip = (Number(page) - 1) * Number(limit);

    const users = await Auth.aggregate([
        { $match: matchStage },
        { $sort: { createdAt: -1 } },
        { $skip: skip },
        { $limit: Number(limit) },
        {
            $lookup: {
                from: "orders",
                let: { userId: "$_id" },
                pipeline: [
                    { $match: { $expr: { $and: [{ $eq: ["$user", "$$userId"] }, { $ne: ["$status", "cancelled"] }] } } },
                    { $group: { _id: null, totalOrders: { $sum: 1 }, totalSpent: { $sum: "$totalAmount" } } },
                ],
                as: "orderStats",
            },
        },
        {
            $addFields: {
                totalOrders: { $ifNull: [{ $arrayElemAt: ["$orderStats.totalOrders", 0] }, 0] },
                totalSpent:  { $ifNull: [{ $arrayElemAt: ["$orderStats.totalSpent",  0] }, 0] },
            },
        },
        { $project: { password: 0, orderStats: 0 } },
    ]);

    const total = await Auth.countDocuments(matchStage);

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