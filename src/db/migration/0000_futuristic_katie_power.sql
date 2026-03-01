CREATE TYPE "public"."chatType" AS ENUM('user', 'ai');--> statement-breakpoint
CREATE TABLE "aiChat" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversationId" uuid NOT NULL,
	"type" "chatType",
	"message" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "aiConversation" (
	"id" uuid PRIMARY KEY NOT NULL,
	"userId" uuid NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"title" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password" text,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "aiChat" ADD CONSTRAINT "aiChat_conversationId_aiConversation_id_fk" FOREIGN KEY ("conversationId") REFERENCES "public"."aiConversation"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "aiConversation" ADD CONSTRAINT "aiConversation_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;