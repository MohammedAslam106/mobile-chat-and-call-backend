import { HumanMessage } from "@langchain/core/messages";
import { graph } from "../ai/graph";
import { db } from "../db/connection";
import { aiConversation } from "../db/schemas/ai-conversation";
import { aiChat } from "../db/schemas/ai-chat";
import { Response } from "express";
import { ChatType } from "../db/schemas/enums";
import { generateTitle } from "../ai/gnerate-title";
import { and, desc, eq } from "drizzle-orm";

export class AIService {
    constructor() { }

    async createNewConversation(threadId: string, userId: string, userMessage: string) {
        try {
            const newTitle = await generateTitle(userMessage) as string;

            console.log('New Title:', newTitle);

            const dbRes = await db.insert(aiConversation).values({
                id: threadId,
                userId,
                title: newTitle
            })

            if (dbRes.command !== 'INSERT') {
                throw Error('Unable create the conversation.')
            }

        } catch (error: any) {
            console.error(error)
            throw Error(error.message || 'Something Went Wrong.')
        }


    }

    async saveChat(type: ChatType, message: string, threadId: string) {
        try {
            const dbRes = await db.insert(aiChat).values({
                conversationId: threadId,
                message,
                type
            })

            if (dbRes.command !== 'INSERT') {
                throw Error('Saving chat to db failed.')
            }
            // return {success:true,message:'Chat saved to db successfully',data:dbRes}
        } catch (error: any) {
            throw Error(error.message || 'Something Went Wrong.')
        }
    }

    async streamAndReturnRes(res: Response, threadId: string, userMessage: string, filesRef?: Express.Multer.File[]) {
        try {
            console.log('🔄 streamAndReturnRes called with:', { threadId, userMessage });

            // In ai.service.ts - convert files to proper format
            const messageContent:any[] = [{ type: "text", text: userMessage }];

            console.log('File mimetype:', filesRef?.[0]?.mimetype);

            filesRef?.forEach(file => {
                if (file.mimetype.startsWith('image/')) {
                    messageContent.push({
                        type: "image_url",
                        image_url: {
                            url: `data:${file.mimetype};base64,${file.buffer.toString('base64')}`
                        }
                    });
                } else if (file.mimetype === 'text/plain') {
                    messageContent.push({
                        type: "text",
                        text: `\n\nFile: ${file.originalname}\nContent: ${file.buffer.toString()}`
                    });
                }
            });

            // new HumanMessage({ content: messageContent })

            const result = graph.streamEvents({
                messages: [new HumanMessage({
                    content: messageContent,
                    // additional_kwargs: {
                    //     attachments: filesRef?.map((f) => {
                    //         return {
                    //             filename: f.originalname,
                    //             mime_type: f.mimetype,
                    //             data: f.buffer.toString('base64')
                    //         }
                    //     })
                    // }
                })]
            }, {
                streamMode: 'messages', version: 'v2',
                runId: threadId,
                configurable: {
                    thread_id: threadId
                }
            })

            let finalResult = '';
            const toolsRes = [];

            // Set SSE headers
            console.log('📡 Setting SSE headers...');
            res.setHeader('Content-Type', "text/event-stream");
            res.setHeader('Cache-Control', 'no-cache');
            res.setHeader('Connection', 'keep-alive');
            // res.setHeader('Access-Control-Allow-Origin', '*');
            // res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
            res.flushHeaders();
            console.log('✅ Headers set and flushed');

            // Send connected status
            console.log('📤 Sending connected event...');
            res.write(`event: connected\ndata: ${JSON.stringify({ status: "connected" })}\n\n`);

            // Stream the content chunks
            console.log('🔄 Starting to process stream chunks...');
            let chunkCount = 0;
            for await (const chunk of result) {
                console.log("Event Name: ", chunk.event);

                if (chunk.event === 'on_tool_start') {
                    console.log("Data Chunk", chunk.name);

                    res.write(`event: toolLoader\ndata: ${JSON.stringify({ toolName: chunk.name })} \n\n`)
                }

                if (chunk.event == 'on_chain_stream') {
                    // console.log('On Chian Stream Chunk: ', chunk.data.chunk); //<--

                    if (chunk.data.chunk[1].name == 'tools') {
                        // console.log(`${chunk.data.chunk[0].name} Tool Res: `, JSON.parse(chunk.data.chunk[0].content));
                        let errorRes = ''
                        try {
                            // INFO: By doing this we will the proper error return from the chatbot. If the JSON.parse failed due to invalid JSON.
                            errorRes = chunk.data.chunk[0].content
                            toolsRes.push({
                                name: chunk.data.chunk[0].name,
                                result: JSON.parse(chunk.data.chunk[0].content)
                            });

                            res.write(`event: toolRes\ndata: ${JSON.stringify({
                                name: chunk.data.chunk[0].name,
                                result: JSON.parse(chunk.data.chunk[0].content)
                            })}\n\n`)
                        } catch (error: any) {
                            if (error instanceof SyntaxError) {
                                console.error('JSON parsing error for tool result:', error.message);
                                // Send the raw content as fallback
                                throw Error(errorRes);
                            } else {
                                console.error('Unexpected error processing tool result:', error.message);

                                throw Error(error.message || "Something Went Wrong.")
                            }
                        }

                    } else if (chunk.data.chunk[0].content) {
                        chunkCount++;
                        const content = chunk.data.chunk[0].content;
                        finalResult += content;

                        // Send each chunk as a message event
                        res.write(`event: message\ndata: ${JSON.stringify({ content })}\n\n`);

                        if (chunkCount % 10 === 0) { // Log every 10th chunk to avoid spam
                            console.log(`📤 Sent ${chunkCount} chunks, latest:`, content);
                        }
                    }

                }

                // if (chunk.data.chunk?.content) {
                //     chunkCount++;
                //     const content = chunk.data.chunk.content;
                //     finalResult += content;

                //     // Send each chunk as a message event
                //     res.write(`event: message\ndata: ${JSON.stringify({content})}\n\n`);

                //     if (chunkCount % 10 === 0) { // Log every 10th chunk to avoid spam
                //         console.log(`📤 Sent ${chunkCount} chunks, latest:`, content);
                //     }
                // }
            }
            console.log(`✅ Stream processing complete. Total chunks: ${chunkCount}, Final result length: ${finalResult.length}`);

            // Send final done event with complete response and session ID
            console.log('📤 Sending done event...');
            res.write(`event: done\ndata: ${JSON.stringify({
                threadId,
                message: 'Response streamed successfully',
                success: true
            })}\n\n`);

            // DON'T end the response here - let the controller handle it
            console.log('✅ Streaming complete, returning to controller');

            return {
                success: true, message: 'Response is streamed.', data: {
                    toolsRes,
                    finalResult
                }
            };
        } catch (error: any) {
            console.error('❌ streamAndReturnRes error:', error);
            console.error('Error stack:', error.stack);

            // Send error event if something goes wrong
            res.write(`event: error\ndata: ${JSON.stringify({
                error: error.message || "Something went wrong"
            })}\n\n`);
            res.end();

            throw Error(error.message || "Something Went Wrong.");
        }
    }

    async getUserChatHistory(userId: string) {
        try {
            const res = (await db.select().from(aiConversation).where(eq(aiConversation.userId, userId)).orderBy(desc(aiConversation.createdAt)));

            return res;
        } catch (error: any) {
            throw Error(error.message || "Something Went Wrong!")
        }
    }

    async getAIConversationByThreadId(threadId: string, userId: string) {
        try {
            const res = await db.select().from(aiChat).where(and(
                eq(aiChat.conversationId, threadId)
            ));

            return {
                success: true,
                message: 'This is the ai conversation for the given threadId',
                data: res
            }
        } catch (error: any) {
            throw Error(error.message || "Something Went Wrong!")
        }
    }
}