import { uploadService } from "../services/upload.service";
import { userChatService } from "../services/user-chat.service";
import { useChatConversationRequestSchema, userSendMessageRequestSchema } from "../types/user-chat.type";
import { AuthenticatedRequest } from "./user.controller";
import { Response } from "express";


export class UserChatController{
    constructor(){}

    async createNewConversation(req:AuthenticatedRequest,res:Response){
        try {
            if(!req.user){
                res.status(403).json({
                    success:false,
                    message:'Unauthorized'
                })
                return
            }

            const body = req.body;

            const {data, success, error} = useChatConversationRequestSchema.safeParse({
                userIds: [body.chatWith, req.user.id]
            });

            if(!success){
                res.status(400).json({
                    success:false,
                    message:'Invalid data'
                })
                return;
            }

            const result = await userChatService.createNewConversationBetweenUsers(data.userIds);

            res.status(200).json({
                ...result
            })
        } catch (error:any) {
            res.status(500).json({
                success:false,
                message: error.message || 'Something went wrong.'
            })
        }
    }

    async sendMessage(req:AuthenticatedRequest, res:Response) {
        try {
            if(!req.user){
                res.status(403).json({
                    success:false,
                    message:'Unauthorized'
                })
                return
            }

            const files = req.files;
            
            const body = req.body;
            
            console.log("body",body);
            
            const {success, data, error} = userSendMessageRequestSchema.safeParse({
                ...body,
                files
            });

            console.log('Data: ', data);
            
            if(!success){
                res.status(400).json({
                    success:false,
                    message:'Invalid data'
                })
                return
            }
            
            // Upload files to S3
            let filesRef
            if(data.files && Array.isArray(data.files) && data.files.length > 0){
                const result = await Promise.all(
                    data.files.map((file)=>{
                        return uploadService.uploadFile(
                            file.buffer,
                            `uploads/shared-files/${req.user?.id}/${file.originalname.split('.').pop()}`,
                            file.mimetype
                        )
                    })
                )

                filesRef = result.flatMap((item)=>item.url);
                
            }
            const newChat = await userChatService.addChat(data.conversationId, req.user, data.message, filesRef, data.postReference);

            await userChatService.sendMessageToUser(newChat.data);
            
            res.status(200).json({
                success:true,
                message:'Successfully send the message to the user'
            })
        } catch (error:any) {
            res.status(500).json({
                success:false,
                message: error.message || 'Something went wrong.'
            })
        }
    }

    async getUserConversations(req:AuthenticatedRequest, res:Response){
        try {
            if(!req.user){
                res.status(403).json({
                    success:false,
                    message:'Unauthorized'
                })
                return;
            }

            const result = await userChatService.getUserConversationsByUserId(req.user.id, Number(req.query.page) || 1, Number(req.query.limit) || 10);

            res.status(200).json({
                ...result
            })
        } catch (error:any) {
            res.status(500).json({
                success:false,
                message:error.message || 'Something went wrong.'
            })
        }
    }


    async getConversationChats (req:AuthenticatedRequest, res:Response) {
        try {
            if(!req.user){
                res.status(403).json({message:'Unauthorized',success:false})
                return
            }

            const conversationId = req.params.conversationId

            if(!conversationId && typeof conversationId !=='string'){
                res.status(400).json({message:'Proper conversation ID is required.'});
                return;
            }

            const page = parseInt((req.query.page || '1') as string);
            const limit = parseInt((req.query.limit || '20') as string)

            const result = await userChatService.conversationChats(req.user.id, conversationId, page, limit)

            res.status(200).json({...result});
        } catch (error:any) {
            res.status(500).json({
                success:false,
                message:error.message || 'Something went wrong.'
            })
        }
    }

    async getUsersDataFromConversationId(req:AuthenticatedRequest, res:Response){
        try {
            if(!req.user){
                res.status(403).json({message:'Unauthorized',success:false})
                return
            }

            const conversationId = req.params.conversationId

            if(!conversationId && typeof conversationId !=='string'){
                res.status(400).json({message:'Proper conversation ID is required.'});
                return;
            }

            const result = await userChatService.getUsersDataFromConversationId(req.user.id, conversationId)

            res.status(200).json({...result});
        } catch (error:any) {
            res.status(500).json({
                success:false,
                message:error.message || 'Something went wrong.'
            })
        }
    }
}

export const userChatController = new UserChatController();