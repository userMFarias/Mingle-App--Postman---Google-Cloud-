const express = require('express')
const router = express.Router()

const User = require('../models/User')
const {registerValidation,loginValidation} = require('../validations/validation')

const bcrypt = require('bcrypt');

const jsonwebtoken = require('jsonwebtoken')

router.post('/register', async(req,res)=>{

    //Validation 1 to check user input
    const {error} = registerValidation(req.body)
    if(error){  
       return res.send({message:error['details'][0]['message']})
    }

    //Validation 2 to check if user exists
    const userExists = await User.findOne({email:req.body.email})
    if(userExists){
        return res.status(400).send({message:'User already exists'})
    }

    //I created a hashed representation of my password 
    const salt = await bcryptjs.genSalt(5)
    const hashedPassword = await bcryptjs.hash(req.body.password,salt)

    //Code to insert data
    const user = new User({ 
        name:req.body.name,
        email:req.body.email,
        password:hashedPassword
    })
    try{
        const savedUser = await user.save()
        res.send(savedUser)
    }catch(err){
        res.status(400).send({message:err})
    }


})

router.post('/login', async(req,res)=>{
    // Check if user exists
    const user = await User.findOne({email:req.body.email})
    if(!user){
        return res.status(400).send({message:'Email not found'})
    }
    
    
    const validPassword = await bcrypt.compare(req.body.password, user.password)
    if(!validPassword){
        return res.status(400).send({message:'Invalid password'})
    }
    
   
    const token = jsonwebtoken.sign(
        {_id:user._id},
        process.env.TOKEN_SECRET,
        {expiresIn: '24h'} 
    )
    
    res.header('auth-token', token).send({
        token:token,
        userId:user._id,
        name:user.name
    })
})
module.exports=router