import { json, pgTable, timestamp, uuid } from "drizzle-orm/pg-core";
import z from "zod";


export const userConversation = pgTable('userConversation',{
    id: uuid('id').primaryKey().defaultRandom(),
    userIds: json('userIds').$type<string[]>().default([]),
    createdAt: timestamp('createdAt').defaultNow().notNull(),
    updatedAt: timestamp('updatedAt').defaultNow().notNull()
})

export type UserConversationType = z.infer<typeof userConversation>;