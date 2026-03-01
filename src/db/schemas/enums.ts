import { pgEnum } from "drizzle-orm/pg-core";

export const chatType = pgEnum('chatType',['user','ai'])

export type ChatType = (typeof chatType)['enumValues'][number];