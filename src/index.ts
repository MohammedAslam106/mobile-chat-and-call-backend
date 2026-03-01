import express from 'express';
import dotenv from 'dotenv'
import cors from 'cors'
import userRouter from './routes/auth.route'
import aiRouter from './routes/ai.route'
import userChatRouter from './routes/user-chat.route'
import {app, server} from './socket'
dotenv.config({
    path:'.env'
})

// const app = express();
const PORT = process.env.PORT || 5000

app.use(express.json())
app.use(cors({
    origin:'*'
}))

app.use('/api/v1/auth', userRouter);
app.use('/api/v1/ai', aiRouter)
app.use('/api/v1/user-chat', userChatRouter)

server.listen(PORT,()=>{
    console.log(`Server listening on port ${PORT}`)
})

