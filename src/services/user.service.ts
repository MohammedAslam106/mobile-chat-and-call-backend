import { eq } from "drizzle-orm";
import { db } from "../db/connection";
import { userTable } from "../db/schemas/user";
import { userDataType, userRegisterRequestType } from "../types/user.types";
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { Response } from "express";
import { GoogleAuth, OAuth2Client } from "google-auth-library";

export class UserServices {
    constructor() {

    }

    async addUserToDb(userData: userRegisterRequestType) {
        try {
            const res = await db.insert(userTable).values({
                ...userData
            }).returning()

            return { success: true, message: "User added to the database", data: res[0] }
        } catch (error: any) {
            throw Error(error.message || "Internal Server Error")
        }
    }

    async encryptPassword(pass: string) {
        try {
            const encryptPass = await bcrypt.hash(pass, 10)

            return { success: true, message: 'Encrypted Password', encryptPassword: encryptPass }
        } catch (error: any) {
            return { success: false, message: error.message }
        }
    }

    async getUserByEmail(email: string) {
        try {
            const res = await db.select().from(userTable).where(
                eq(userTable.email, email)
            )

            if (res.length == 0) {
                // throw Error('User Not Found')
                return { success: false, message: 'User Not Found' }
            }

            return { success: true, message: 'User Found With Given Id', data: res[0] || undefined }
        } catch (error: any) {
            throw Error(error.message || "Internal Server Error")
        }
    }

    async generateToken(name: string, email: string, id: string, isEmailVerified: boolean, profileImage?: string) {
        try {
            const res = jwt.sign({
                name, email, id, isEmailVerified, profileImage
            }, process.env.JWT_SECRET!)

            return { success: true, message: 'Token is generated', token: res }
        } catch (error: any) {
            throw Error(error.message || "Internal Server Error")
        }
    }

    async attachTokenToRes(res: Response, token: string) {
        try {
            res.cookie('token', token, {
                httpOnly: true,
                secure: process.env.ENV == 'dev' ? false : true,
                maxAge: 24 * 60 * 60 * 1000
            })
        } catch (error: any) {
            throw Error(error.message || "Internal Server Error")
        }
    }

    async comparePassword(pass: string, encryptedPass: string) {
        try {
            const res = await bcrypt.compare(pass, encryptedPass)

            return { success: res, message: 'Password Is Compared' }
        } catch (error: any) {
            return {
                success: false,
                message: error.message || "Internal Server Error"
            }
        }
    }

    async verifyGoogleToken(token: string) {
        try {
            const client = new OAuth2Client({
                clientId: process.env.GOOGLE_WEB_CLIENT_ID,
                clientSecret: process.env.GOOGLE_CLIENT_SECRET
            })

            const ticket = await client.verifyIdToken({
                idToken: token,
                audience: process.env.GOOGLE_WEB_CLIENT_ID
            });

            const payload = ticket.getPayload();

            if (!payload) {
                throw new Error('Invalid Google token payload');
            }



            return { success: true, message: 'Google Token Verified', data: payload }
        } catch (error: any) {
            throw Error(error.message || "Internal Server Error")
        }
    }
}
