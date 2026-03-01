import { desc, eq, inArray, sql } from "drizzle-orm"
import { redisClient } from "../config/redis.config"
import { db } from "../db/connection"
import { userChat } from "../db/schemas/user-chat"
import { userConversation } from "../db/schemas/user-conversation"
import { io } from "../socket"
import { userTable } from "../db/schemas/user"
import { userDataType } from "../types/user.types"
import { NewChatType } from "../types/user-chat.type"


export class UserChatService {
    constructor() { }

    async createNewConversationBetweenUsers(userIds: string[],) {
        try {
            const res = await db.insert(userConversation).values({
                userIds
            })

            return {
                success: true,
                message: 'Successfully created the conversation for the user.',
                data: res
            }
        } catch (error: any) {
            throw Error(error.message || 'Unable to create the conversation between users.')
        }
    }

    async addChat(conversationId: string, userData: userDataType, message?: string, filesReference?: string[], postReference?: string) {
        try {
            const res = await db.insert(userChat).values({
                conversationId,
                message,
                filesReference,
                postReference,
                userId:userData.id
            }).returning()

            return {success:true, message:'Message added', data:{...res[0], userData}}
        } catch (error: any) {
            throw Error(error.message || 'Unable to send the chat to the user.')
        }
    }

    async sendMessageToUser(newChat:NewChatType) {
        try {
            // const socketConnectionData = await redisClient.hGetAll(receiverUserId);

            // io.to(socketConnectionData.objectId).emit('message', JSON.stringify({
            //     message, fileReference, postReference
            // }))

            io.to(newChat.conversationId).emit('new-message', ({
                newChat
            }))
        } catch (error: any) {
            throw Error(error.message || 'Error sending the message.')
        }
    }

    async getUserConversationsByUserId(userId: string, page: number, limit: number) {
        try {
            const skip = (page - 1) * limit;

            // First, get conversations where user is a participant
            const conversations = await db.select({
                userConversation: userConversation
            }).from(userConversation).where(
                sql`${userId} = ANY(SELECT json_array_elements_text(${userConversation.userIds}))`
            ).limit(limit).offset(skip);

            if (conversations.length === 0) {
                return {
                    success: true,
                    message: 'No conversations found for user.',
                    data: []
                }
            }

            // For each conversation, get the other user IDs and latest chat timestamp
            const conversationsWithDetails = await Promise.all(
                conversations.map(async (conversation) => {
                    // Get other user IDs from the userIds array
                    const otherUserIds = conversation.userConversation.userIds?.filter((id: string) => id !== userId) || []

                    // Get other users data
                    let otherUsers: any = []
                    if (otherUserIds.length > 0) {
                        otherUsers = await db.select().from(userTable).where(inArray(userTable.id, otherUserIds))
                    }

                    // Get latest chat timestamp for sorting (but don't return the chat data)
                    const latestChatTime = await db.select({
                        updatedAt: userChat.updatedAt
                    }).from(userChat)
                        .where(eq(userChat.conversationId, conversation.userConversation.id))
                        .orderBy(desc(userChat.updatedAt))
                        .limit(1)

                    return {
                        conversation,
                        otherUsers,
                        lastActivity: latestChatTime[0]?.updatedAt || conversation.userConversation.updatedAt
                    }
                })
            )

            // Sort by latest chat time (most recent conversations first)
            conversationsWithDetails.sort((a, b) => {
                const aTime = a.lastActivity
                const bTime = b.lastActivity
                return new Date(bTime).getTime() - new Date(aTime).getTime()
            })

            // Pagination
            const totalConversations = await db.select({ count: sql<number>`count(*)` }).from(userConversation).where(
                sql`${userId} = ANY(SELECT json_array_elements_text(${userConversation.userIds}))`
            )
            const hasNextPage = page < Math.ceil(totalConversations[0].count / limit)
            const hasPreviousPage = page > 1

            return {
                success: true,
                message: 'Successfully fetched user conversations.',
                data: {
                    conversations: conversationsWithDetails,
                    pagination: {
                        totalConversations: totalConversations[0].count,
                        page,
                        totalPages: Math.ceil(totalConversations[0].count / limit),
                        hasNextPage,
                        hasPreviousPage
                    }
                }
            }
        } catch (error: any) {
            throw Error(error.message || "Error getting user conversations.")
        }
    }

    async conversationChats(userId: string, conversationId: string, page: number, limit: number) {
        try {
            const skip = (page - 1) * limit

            const result =
                await db.select({
                    id: userChat.id,
                    conversationId: userChat.conversationId,
                    userId: userChat.userId,
                    message: userChat.message,
                    filesReference: userChat.filesReference,
                    postReference: userChat.postReference,
                    createdAt: userChat.createdAt,
                    updatedAt: userChat.updatedAt,
                    userData: {
                        name: userTable.name,
                        email: userTable.email,
                        isEmailVerified: userTable.isEmailVerified,
                        profileImage: userTable.profileImage
                    }
                })
                    .from(userChat)
                    .leftJoin(userTable, eq(userTable.id, userChat.userId))
                    .where(eq(userChat.conversationId, conversationId))
                    .orderBy(desc(userChat.createdAt))
                    .offset(skip)
                    .limit(limit);

            // Pagination
            const totalChats = await db.$count(userChat, eq(userChat.conversationId, conversationId));
            const totalPages = Math.ceil(totalChats / limit);
            const hasNextPage = page < totalPages;
            const hasPreviousPage = page > 1;

            return {
                success: true,
                message: 'Retrieved all the chats for given conversation id',
                data: {
                    chats: result,
                    pagination: {
                        currentPage: page,
                        totalPages,
                        totalChats,
                        hasNextPage,
                        hasPreviousPage
                    }
                }
            }

        } catch (error: any) {
            throw Error(error.message || 'Something went wrong.')
        }
    }

    async getUsersDataFromConversationId(userId: string, conversationId: string) {
        try {
            const conversation = await db.select().from(userConversation).where(eq(userConversation.id,conversationId)).limit(1);

            if(conversation.length === 0) {
                throw Error('Conversation not found.')
            }

            const userIds = conversation[0].userIds;

            const otherUserIds = userIds?.filter((id: string) => id !== userId);

            const otherUsersData = await db.select({
                id: userTable.id,
                name: userTable.name,
                email: userTable.email,
                isEmailVerified: userTable.isEmailVerified,
                profileImage: userTable.profileImage
            }).from(userTable).where(inArray(userTable.id, otherUserIds || []));
            
            return {
                success: true,
                message: 'Successfully fetched other users data.',
                data: {
                    users: otherUsersData
                }
            }
        } catch (error:any) {
            throw Error(error.message || 'Something went wrong.')
        }
    }
}

export const userChatService = new UserChatService();