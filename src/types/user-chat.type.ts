import z from "zod";


export const useChatConversationRequestSchema = z.object({
    userIds: z.array(z.string())
})

export const fileSchema = z.object({
    fieldname: z.string(),
    originalname: z.string(),
    encoding: z.string(),
    mimetype: z.string().refine(mimetype => mimetype.startsWith('image/'), {
        message: "Only image files are allowed",
    }),
    size: z.number().max(5 * 1024 * 1024, {
        message: "File size must be less than 5MB",
    }),
    buffer: z.any(), // Represents the file data in memory (Node.js Buffer)
    // path: z.string().optional(), // Use if storing files on disk
});

export type UseChatConversationRequestType = z.infer<typeof useChatConversationRequestSchema>

export const userSendMessageRequestSchema = z.object({
    conversationId: z.string(),
    message: z.string().optional(),
    files: z.array(fileSchema).optional(),
    postReference: z.string().optional()
})

export type UserSendMessageRequestType = z.infer<typeof userSendMessageRequestSchema>

export const newChatData = z.object({
    userData: z.object({
        id: z.string().optional(),
        name: z.string(),
        email: z.string(),
        isEmailVerified: z.boolean(),
        profileImage: z.string()
    }),
    id: z.string(),
    createdAt: z.date(),
    updatedAt: z.date(),
    message: z.string().or(z.null()),
    conversationId: z.string(),
    userId: z.string(),
    filesReference: z.array(z.string()).or(z.null()),
    postReference: z.string().or(z.null())
})

export type NewChatType = z.infer<typeof newChatData>