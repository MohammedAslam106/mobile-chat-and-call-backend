import { Server } from 'socket.io'
import { createServer } from 'node:http'
import express from 'express'
import { redisClient } from './config/redis.config';


const app = express();

const server = createServer(app);
export const io = new Server(server);

io.on('connection', async (socket) => {
    const socketId = socket.id;
    const data = socket.handshake.auth;

    console.log('Connecting with user data', data);

    // TODO: When we have the more data we will use the hSet.
    await redisClient.hSet(`${data.userId}`, {
        socketId,
        isConnected: 'true',
        lastConnected: Date.now()
    })

    // TODO: For now we are only storing the userId as a key and socketId as an value
    // await redisClient.set(`${data.userId}`, socketId);

    // socket.emit()
    // socket.broadcast()
    // socket.disconnect()

    // Chat in a room.
    socket.on('join-chat-room', async (data) => {
        console.log(`User Joined ${data.conversationId} Room.`);

        await socket.join(data.conversationId);
    })

    /**
     * User leaves a chat room
     */
    socket.on("leave-chat-room", async (data) => {
        console.log(`User ${data.userId} left room ${data.conversationId}`);

        socket.leave(data.conversationId);

        // Don't know much about the line below what is it doing.
        socket.to(data.conversationId).emit("user-left-room", {
            userId: data.userId,
        });
    });

    // Calling Requests. (data: {targetUsers: string[], displayName: string})
    socket.on("call:request", async (data) => {
        const targetUsers = data.targetUsers; // Array of userIds

        console.log('Target Users', targetUsers);
        console.log('Display Name', data.displayName);

        const onlineTargetUsers = await Promise.all(targetUsers.map(async (userId:string) => {
            // Check if the user is online by checking the Redis hash value
            const isConnected = await redisClient.hGetAll(`${userId}`);
            if(isConnected && isConnected.isConnected === 'true') {
                return isConnected; // Return the connection details if the user is online
            }
        }));

        console.log('Online Target Users', onlineTargetUsers);
        console.log('From Socket ID', socket.id);

        onlineTargetUsers.forEach(async (connection:any) => {
            io.to(connection.socketId).emit("call:incoming", {
                from: socket.id,
                displayName: data.displayName
            });
        });

        // io.to(data.conversationId).emit("call:incoming", {
        //     from: socket.id,
        //     displayName: data.displayName
        // });
    });

    socket.on("call:accept", async (data) => {
        const socketId = data.socketIdWhoseCallIsAccepted; // socketId of the user whose call is accepted.

        console.log('SocketId of the user: ', socketId);

        if(!socketId) return;

        io.to(socketId).emit("call:accepted", {
            from: socket.id
        });
    });

    // WebRTC Connections. (We will receive the socketId of the user we want to call and then we will send the offer, answer and ice candidates to that user.)
    socket.on("call:offer", data => {
        io.to(data.to).emit("call:offer", {
            from: socket.id,
            offer: data.offer,
        });
    });

    socket.on("call:answer", data => {
        io.to(data.to).emit("call:answer", {
            answer: data.answer,
        });
    });

    socket.on("call:ice", data => {
        io.to(data.to).emit("call:ice", {
            candidate: data.candidate,
        });
    });

    socket.on('disconnect', async () => {
        // Update the hash value
        await redisClient.hSet(`${data.userId}`, {
            socketId,
            isConnected: 'false',
            lastConnected: Date.now()
        })
    })
})

export {
    server,
    app
}