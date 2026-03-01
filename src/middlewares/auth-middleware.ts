import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { userDataType } from '../types/user.types';

declare global {
    namespace Express {
        interface Request {
            user?: userDataType;
        }
    }
}

export default async function authMiddleware(req:Request, res:Response, next:NextFunction) {
    try {
        
        const token = req.headers.authorization?.replace('Bearer ','').trim()

        // console.log(token)
    
        if(!token){
            res.status(403).json({
                success:false,message:'Token is required'
            })
            return;
        }
    
        const userData = jwt.verify(token,process.env.JWT_SECRET!) as userDataType;
    
        if(!userData.id){
            throw Error('Invalid or expired token')
        }

        req.user = userData;
        next();
    } catch (error:any) {
        console.error(error)
        res.json({
            message:error.message || 'Invalid or expired token',
            success:false
        })
    }
}