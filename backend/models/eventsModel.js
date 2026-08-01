const mongoose=require('mongoose');

const eventSchema=new mongoose.Schema({
    creatorId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Creators",
    },
    eventName:{
        type:String,
        required:true,
    },
    maxSeats:{
        type:Number,
        required:true,
    },
    AvailableSeats:{
        type:Number,
        required:true,
        min:0,
    },
    Date:{
        type:Date,
        required:true,
    },
    venue:{
        type:String,
        required:true,
    },
    Description:{
        type:String,
        required:true,
    },
    bannerImage:{
        type:String,
        default:"https://thumbs.dreamstime.com/b/cute-pastel-purple-ribbon-banner-outline-design-element-text-placeholder-simple-blank-black-isolated-white-465612396.jpg"
    },
    ticketPrice:{
        type:Number,
        required:true,
    },
    verified:{
        type:Boolean,
        default:true,
    }
})

const EventModel=mongoose.model("Events",eventSchema);

module.exports=EventModel;