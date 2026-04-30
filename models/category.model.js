import mongoose from "mongoose";
//   {
//     id:"bouquets",
//     name:"Fresh Bouquets",
    // emoji:"💐",
    // count:24,
//     desc:"Handcrafted fresh flower bouquets for every occasion",
//     img:"https://images.unsplash.com/photo-1490750967868-88df5691cc3f?w=800&q=85",
//     color:"#e8a598",
//     tags:["Birthday","Anniversary","Romance","Congratulations"],
//   },
const categorySchema = new mongoose.Schema({
    name:{
        type:String,
        required:[true,"Name is required"],
        trim:true
    },
    emoji:{
        type:String,
        trim:true
    },
    desc:{
        type:String,
        required:[true,"Description is required"],
        trim:true
    },
    img:{
        type:String,
        required:[true,"Image URL is required"],
        trim:true
    },
    color:{
        type:String,
        required:[true,"Color is required"],    
        trim:true
    },
    tags:{
        type:[String],
        required:[true,"Tags are required"],
        validate:{
            validator:function(value){
                return value.length > 0;
            },
            message:"At least one tag is required"
        }
    }
},{timestamps:true});

export default mongoose.model("Category", categorySchema);