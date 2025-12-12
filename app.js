const express = require('express')
const app = express()

const mongoose = require('mongoose')
const bodyParser = require('body-parser')
require('dotenv/config')

app.use(bodyParser.json())

const postsRoute = require('./routes/posts')
const authRoute = require('./routes/auth')
const Post = require('./models/Post')

app.use('/api/user',authRoute)
app.use('/posts',postsRoute)

mongoose.connect(process.env.DB_CONNECTOR)
  .then(() => console.log('DB is connected'))
  .catch(err => console.log('Connection error:', err));


setInterval(async () => {
    try{
        await Post.updateMany(
            {
                expirationTime: {$lt: new Date()},
                status: 'Live'
            },
            {
                $set: {status: 'Expired'}
            }
        )
    }catch(err){
        console.log('Error updating expired posts:', err)
    }
}, 60000) 

app.listen(3000,()=>{
    console.log('Server is running')
})