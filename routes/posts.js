const express = require('express')
const router = express.Router()
const User = require('../models/User')  
const Post = require('../models/Post')
const verifyToken = require('../verifyToken')


router.post('/',verifyToken, async(req,res)=>{ 
    
    let expirationTime;
    
    if(req.body.expirationMinutes){
        expirationTime = new Date()
        expirationTime.setMinutes(expirationTime.getMinutes() + req.body.expirationMinutes)
    }
    else if(req.body.expirationTime){
        expirationTime = new Date(req.body.expirationTime)
    }
    else{
        expirationTime = new Date()
        expirationTime.setMinutes(expirationTime.getMinutes() + 60)
    }

    const postData = new Post({
        user:req.body.user,
        title:req.body.title,
        text:req.body.text,
        topic:req.body.topic,
        expirationTime:expirationTime  // ← FIXED: was expirationMinutes
    })
    
    try{
        const postToSave = await postData.save()
        res.send(postToSave)
    }catch(err){
        res.send({message:err})
    }
})

router.get('/', verifyToken,async(req,res)=>{
    try{
        const getPosts = await Post.find().populate('user', 'name')
        res.send(getPosts)
    }catch(err){
        res.send({message:err})
    }
})

router.get('/topic/:topicName', verifyToken, async(req,res)=>{
    try{
        console.log('Looking for topic:', req.params.topicName)
        
        const getPostsByTopic = await Post.find({
            topic: { $in: [req.params.topicName] }  
        }).populate('user', 'name')
        
        console.log('Found posts:', getPostsByTopic)
        console.log('Number of posts:', getPostsByTopic.length)
        
        res.send(getPostsByTopic)
    }catch(err){
        console.log('Error occurred:', err)
        res.send({message:err})
    }
})

router.get('/topic/:topicName/expired', verifyToken, async(req,res)=>{
    try{
        const getExpiredPosts = await Post.find({
            topic: { $in: [req.params.topicName] },  
            status:'Expired'
        }).populate('user', 'name')
        res.send(getExpiredPosts)
    }catch(err){
        res.send({message:err})
    }
})

router.get('/topic/:topicName/highest-interest', verifyToken, async(req,res)=>{
    try{
        const posts = await Post.find({
            topic: { $in: [req.params.topicName] },  
            status:'Live'
        }).populate('user', 'name')
        
        if(posts.length === 0){
            return res.send({message:'No active posts found'})
        }
        
        const highestInterestPost = posts.reduce((prev, current) => {
            const prevInterest = prev.likes.length + prev.dislikes.length
            const currentInterest = current.likes.length + current.dislikes.length
            return currentInterest > prevInterest ? current : prev
        })
        
        res.send(highestInterestPost)
    }catch(err){
        res.send({message:err})
    }
})

router.get('/:postId', verifyToken, async(req,res)=>{
    try{
        const getPostById = await Post.findById(req.params.postId).populate('user', 'name')
        res.send(getPostById)
    }catch(err){
        res.send({message:err})
    }
})

router.patch('/:postId', verifyToken,async(req,res) =>{
    try{
         const updatePostById = await Post.updateOne(
            {_id:req.params.postId},
            {$set:{
                user:req.body.user,
                title:req.body.title,
                text:req.body.text,
                topic:req.body.topic,
                expirationTime:req.body.expirationTime  
                }
            })
        res.send(updatePostById)    
    }catch(err){
        res.send({message:err})
    }
})

router.post('/:postId/like', verifyToken, async(req,res)=>{
    try{
        const post = await Post.findById(req.params.postId)
        
        if(!post){
            return res.status(404).send({message:'Post not found'})
        }
        
       
        if(post.status === 'Expired' || new Date() > post.expirationTime){
            return res.status(400).send({message:'Cannot like an expired post'})
        }
        
        if(post.user.toString() === req.body.userId){
            return res.status(400).send({message:'Cannot like your own post'})
        }
        
        if(post.likes.includes(req.body.userId)){
            return res.status(400).send({message:'Already liked this post'})
        }
        
        post.dislikes = post.dislikes.filter(id => id.toString() !== req.body.userId)
        
        post.likes.push(req.body.userId)
        
        await post.save()
        res.send(post)
    }catch(err){
        res.send({message:err})
    }
})

router.post('/:postId/dislike', verifyToken, async(req,res)=>{
    try{
        const post = await Post.findById(req.params.postId)
        
        if(!post){
            return res.status(404).send({message:'Post not found'})
        }
        
        // ← FIXED: was expirationMinutes, should be expirationTime
        if(post.status === 'Expired' || new Date() > post.expirationTime){
            return res.status(400).send({message:'Cannot dislike an expired post'})
        }
        
        if(post.user.toString() === req.body.userId){
            return res.status(400).send({message:'Cannot dislike your own post'})
        }
        
        if(post.dislikes.includes(req.body.userId)){
            return res.status(400).send({message:'Already disliked this post'})
        }
        
        post.likes = post.likes.filter(id => id.toString() !== req.body.userId)
        
        post.dislikes.push(req.body.userId)
        
        await post.save()
        res.send(post)
    }catch(err){
        res.send({message:err})
    }
})

router.post('/:postId/comment', verifyToken, async(req,res)=>{
    try{
        const post = await Post.findById(req.params.postId)
        
        if(!post){
            return res.status(404).send({message:'Post not found'})
        }
        
        // ← FIXED: was expirationMinutes, should be expirationTime
        if(post.status === 'Expired' || new Date() > post.expirationTime){
            return res.status(400).send({message:'Cannot comment on an expired post'})
        }
        
        const newComment = {
            user:req.body.userId,
            comment:req.body.comment
        }
        
        post.comments.push(newComment)
        
        await post.save()
        res.send(post)
    }catch(err){
        res.send({message:err})
    }
})

router.delete('/:postId', verifyToken, async(req,res)=>{
    try{
        const deletePostById = await Post.deleteOne({_id:req.params.postId})
        res.send(deletePostById)
    }catch(err){
        res.send({message:err})
    }    
})

module.exports = router