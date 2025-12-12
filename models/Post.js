const mongoose = require('mongoose')

const PostSchema = mongoose.Schema({
    user:{
        type:mongoose.Schema.Types.ObjectId,
        required:true,
        ref: 'User'
    },
    
    title:{
        type:String,
        required:true
    },
    text:{
        type:String,
        required:true
    },
   
    comments:   [{ 
    
                    user:      {    type: mongoose.Schema.Types.ObjectId, 
                        ref: 'User' , required: true}, 
                    comment:   {    type: String,
                                    required: true,                                  
                                },    
                    stamp: {    type: Date, 
                        default: Date.now } ,
                    
    }],
    status:{
        type:String,
        enum:['Live', 'Expired'],
        default:'Live'  
    },
     topic:{
        type:[String],
        required:true,
        enum:['Politics', 'Health', 'Sport', 'Tech']
    },
    expirationTime:{
        type:Date,
        required:true
    },
    
    date:{
        type:Date,
        default:Date.now
    },
    likes:      [{ 
                    type: mongoose.Schema.Types.ObjectId, 
                    ref: 'User'  } ], 
    
    dislikes:   [{  
                    type: mongoose.Schema.Types.ObjectId, 
                    ref: 'User'  } ], 

})

module.exports = mongoose.model('posts', PostSchema)


