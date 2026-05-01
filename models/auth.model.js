import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken"; 
const authSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Name is required"],
        trim:true
    },
    email: {
        type: String,
        required: [true, "Email is required"],
        unique: true,
        trim:true
    },
    password: {
        type: String,
        required: [true, "Password is required"],
        minlength: [6, "Password must be at least 6 characters long"]
    },
    contactNumber: {
        type: String,
        required: [true, "Contact Number is required"],
        trim:true,
    },
    role: {
        type: String,
        enum: ["user", "admin"],
        default: "user",
    },
    active: {
        type: Boolean,
        default: true,
    },
    profileImage: {
        type: String,
        default: "",
    },
},{timestamps:true});


// 🔒 Save karne se pehle password automatically hash ho jaata hai
authSchema.pre("save", async function () {
    if (!this.isModified("password")) return;
    this.password = await bcrypt.hash(this.password, 10);
});

// ✅ Login ke time password check karne ke liye
authSchema.methods.isPasswordCorrect = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password); // true / false return karega
};

// 🎟️ JWT Token generate karne ke liye
authSchema.methods.generateToken = function () {
    return jwt.sign(
        { _id: this._id, email: this.email },   // payload (token ke andar ye data hoga)
        process.env.JWT_SECRET,                  // secret key (.env se lena hai)
        { expiresIn: process.env.JWT_EXPIRY || "7d" } // token kitne din valid rahega
    );
};


export default mongoose.model("Auth", authSchema);