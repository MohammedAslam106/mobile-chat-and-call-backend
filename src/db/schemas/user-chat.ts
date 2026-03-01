import { json, PgArray, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { userConversation } from "./user-conversation";
import z from "zod";
import { userTable } from "./user";


export const userChat = pgTable('userChat',{
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversationId').notNull().references(()=>userConversation.id),
    userId: uuid('userId').notNull().references(()=>userTable.id),
    message: text('message'),
    filesReference: json('filesReference').$type<string[]>().default([]), // THE FILES URL
    postReference: text('postReference'), // POST URL 
    createdAt: timestamp('createdAt').defaultNow().notNull(),
    updatedAt: timestamp('updatedAt').defaultNow().notNull()
})


export type UserChatType = z.infer<typeof userChat>