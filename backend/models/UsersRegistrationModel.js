const mongoose=require('mongoose')

const UsersRegistrationSchema=new mongoose.Schema({
    user_id:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Users",
    },
    event_id:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Events",
    },
    seatsBooked:{
        type:Number,
        required:true,
    },
    status:{
        type:String,
        required:true,
    }
})

const UsersRegistrationModel=mongoose.model("UserRegistrations",UsersRegistrationSchema);

module.exports=UsersRegistrationModel;