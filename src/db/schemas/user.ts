import { randomUUID } from 'crypto';
import { boolean, pgTable, text, uuid } from 'drizzle-orm/pg-core';

export const userTable = pgTable('user', {
    id: uuid('id').$defaultFn(() => randomUUID()).notNull().primaryKey(),
    name: text('name').notNull(),
    email: text('email').unique().notNull(),
    password: text('password'),
    isEmailVerified: boolean('isEmailVerified').default(false).notNull(),
    profileImage: text('profileImage').default('https://avatar.iran.liara.run/public')
});

export type UserTableType = typeof userTable.$inferSelect;
