import express from 'express';
import { AIController } from '../controllers/ai.controller';
import authMiddleware from '../middlewares/auth-middleware';
import multer from 'multer';

const router = express.Router();

const aiController = new AIController();

router.use(authMiddleware);

const storage = multer()

router.post('/chat', storage.array('files',5),(req,res)=>aiController.newChat(req,res));
router.post('/chat/:threadId', storage.array('files',5),(req,res)=>aiController.continueChat(req,res));

router.get('/history',(req,res)=>aiController.getUserChatHistory(req,res))

router.get('/chat/:threadId', (req,res) => aiController.getConversationByThreadId(req,res))

export default router;