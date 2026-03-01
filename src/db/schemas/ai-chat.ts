import { json, pgTable, uuid,text, pgEnum } from "drizzle-orm/pg-core";
import { aiConversation } from "./ai-conversation";
import { chatType } from "./enums";



export const aiChat = pgTable('aiChat',{
    id:uuid('id').notNull().primaryKey().defaultRandom(),
    conversationId:uuid('conversationId').notNull().references(() => aiConversation.id),
    type:chatType(),
    message:text('message').notNull()
})


export type AiChatTableType = typeof aiChat.$inferSelect;