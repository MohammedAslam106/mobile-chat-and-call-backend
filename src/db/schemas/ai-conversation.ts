import { randomUUID } from 'crypto'
import {pgTable, uuid, timestamp, text} from 'drizzle-orm/pg-core'
import { userTable } from './user';

export const aiConversation = pgTable('aiConversation', {
    id: uuid('id').$defaultFn(() => randomUUID()).notNull().primaryKey(),
    userId: uuid('userId').notNull().references(()=>userTable.id),
    createdAt: timestamp('createdAt').defaultNow().notNull(),
    updatedAt: timestamp('updatedAt').defaultNow().notNull(),
    title: text('title').notNull()
})

export type AiConversationTableType = typeof aiConversation.$inferSelect;