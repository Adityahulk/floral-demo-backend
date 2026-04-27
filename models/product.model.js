import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, "Title is required"],
        trim:true
    },
    description: {
        type: String,
        required: [true, "Description is required"],
        trim:true
    },
    price: {
        type: Number,
        required: [true, "Price is required"]
    },
    image: {
        type: String,
        required: [true, "Image is required"]
    },  
    quantity: {
        type: Number,
        required: [true, "Quantity is required"]
    },
    category: {
        type: String,
        required: [true, "Category is required"],
        trim:true
    },
},{timestamps:true});

export default mongoose.model("Product", productSchema);