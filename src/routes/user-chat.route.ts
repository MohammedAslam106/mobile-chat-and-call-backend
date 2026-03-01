

import { Router } from "express";
import authMiddleware from "../middlewares/auth-middleware";
import { userChatController } from "../controllers/user-chat.controller";
import multer from "multer";

const router = Router()

router.use(authMiddleware)

const upload = multer({
    limits: {fileSize: 5*1000*1000} // 5 mb is the limit of the file
})

router.post('/new-conversation', (req,res)=> userChatController.createNewConversation(req,res));


router.post('/send-message', upload.array('files', 5), (req,res)=>userChatController.sendMessage(req,res));

router.get('/get-user-conversations', (req,res) => userChatController.getUserConversations(req,res))

router.get('/get-conversation-chats/:conversationId', (req,res) => userChatController.getConversationChats(req,res))

router.get('/get-users-data/:conversationId', (req,res) => userChatController.getUsersDataFromConversationId(req,res))

export default router;