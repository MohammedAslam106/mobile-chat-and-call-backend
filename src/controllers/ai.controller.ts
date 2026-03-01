import { AIService } from "../services/ai.service";
import { uploadService } from "../services/upload.service";
import { AuthenticatedRequest } from "./user.controller";
import { Response } from "express";


export class AIController{
    private aiService = new AIService();

    constructor(){};

    async newChat(req:AuthenticatedRequest,res:Response){
        try {
            console.log('=== NEW CHAT REQUEST ===');
            
            const {userMessage} = req.body
            const userId = req.user?.id;

            const files = req.files
            
            if(!userId || !userMessage){
                res.status(400).json({
                    message:'Invalid request',
                    success:false,
                })
                return;
            }

            let filesUrl:string[] = []
            if(files && files.length!==0){
                (files as Express.Multer.File[]).forEach(async(f)=>{
                    const buffer = Buffer.from(f.buffer);
                    const uploadData = await uploadService.uploadFile(buffer, `${crypto.randomUUID()}-${f.filename}.${f.mimetype.split('/')[1]}`, f.mimetype);

                    filesUrl.push(uploadData.url);
                })
            }
            
            const threadId = crypto.randomUUID();
            
            // CREATE NEW CONVERSATION
            await this.aiService.createNewConversation(threadId,userId,userMessage)

            // SAVE USER MESSAGE
            await this.aiService.saveChat('user',JSON.stringify({
                userMessage,
                filesRef: filesUrl
            }),threadId);

            // STREAM THE RESPONSE AND GET THE RESULT OF IT
            const aiRes = await this.aiService.streamAndReturnRes(res,threadId,userMessage, files as Express.Multer.File[]);

            // SAVE AI RESPONSE
            console.log('💾 Saving AI response...');
            await this.aiService.saveChat('ai',JSON.stringify(aiRes.data),threadId);
            console.log('✅ AI response saved');

            // Now end the response after saving to database
            console.log('🔚 Ending response after DB save...');
            res.end();
            console.log('✅ Response ended successfully');
        } catch (error:any) {
            console.error('❌ Controller error:', error);
            console.error('Error stack:', error.stack);
            
            // Only send JSON error if headers haven't been sent (i.e., streaming hasn't started)
            if (!res.headersSent) {
                console.log('📤 Sending JSON error response');
                res.status(500).json({
                    message:error.message || 'Something Went Wrong.',
                    success:false
                });
            } else {
                // If streaming has started, send error event
                console.log('📤 Sending stream error event');
                res.write(`event: error\ndata: ${JSON.stringify({
                    error: error.message || 'Something Went Wrong.'
                })}\n\n`);
                res.end();
            }
        }

    }

    async continueChat(req:AuthenticatedRequest,res:Response){
        try {
            console.log('INSIDE THE CONTINUE CHAT')
            const threadId = req.params.threadId;
            // const queryObj = req.query;
            const {userMessage} = req.body;
            const userId = req.user?.id;

            // const userMessage = queryObj.userMessage as string;
    
            if(!userId || !userMessage || !threadId){
                res.status(400).json({
                    message:'Invalid request',
                    success:false,
                })
                return;
            }

            // SAVE USER MESSAGE
            await this.aiService.saveChat('user',userMessage,threadId);

            // STREAM THE RESPONSE AND GET THE RESULT OF IT
            const aiRes = await this.aiService.streamAndReturnRes(res,threadId,userMessage);

            // SAVE AI RESPONSE
            await this.aiService.saveChat('ai',JSON.stringify(aiRes.data),threadId);

            res.end(JSON.stringify(aiRes));
        } catch (error:any) {
            res.status(500).json({
                message:error.message || 'Something Went Wrong.',
                success:false
            })
        }
    }

    async getUserChatHistory(req:AuthenticatedRequest,res:Response){
        try {
            if(!req.user){
                res.status(400).json({
                    message:'Invalid Request',
                    success:false
                })
                return
            }

            const chatHistory = await this.aiService.getUserChatHistory(req.user.id);

            res.json({
                message:'User chat history is fetched',
                success:true,
                data:chatHistory
            })
        } catch (error:any) {
            console.error(error)
            res.status(500).json({
                success:false,
                message:error.message || "Something went wrong.",
            })
        }
    }

    async getConversationByThreadId(req:AuthenticatedRequest, res:Response){
        try {
            const params = req.params;
            if(!params.threadId || !req.user?.id){
                res.status(404).json({
                    success:false,
                    message:'threadId and userId are required'
                })
                return;
            }

            const conversation = await this.aiService.getAIConversationByThreadId(params.threadId as string, req.user.id);

            res.status(200).json({
                ...conversation
            });

        } catch (error:any) {
            res.status(500).json({
                success:false,
                message:error.message || "Something went wrong."
            })
        }
    }
}