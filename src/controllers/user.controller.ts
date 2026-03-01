import { Request, Response } from "express";
import { userDataType, userLoginRequestSchema, userRegisterRequestSchema } from "../types/user.types";
import { UserServices } from "../services/user.service";

export interface AuthenticatedRequest extends Request{
    user?: userDataType
}


export class UserControllers{
    private userServices = new UserServices()
    
    constructor(){
    }

    registerNewUser = async(req:Request,res:Response)=>{
        try {
            const body = req.body
            const {success,data,error} = userRegisterRequestSchema.safeParse(body)

            if(!success || !data){
                res.json({
                    success:false, message:error.message
                })
                return
            }

            const isUserExist = await this.userServices.getUserByEmail(data.email);

            if(isUserExist.success){
                res.json({
                    success:false,message:'User already exist'
                }).status(400)
                return
            }

            const encryptPass = await this.userServices.encryptPassword(data.password!)

            if(!encryptPass.success || !encryptPass.encryptPassword){
                throw Error('Something Went Wrong.')
            }

            const result = await this.userServices.addUserToDb({
                ...data,
                password:encryptPass.encryptPassword
            })

            if(!result?.success){
                throw Error(result.message)
            }

            const genToken = await this.userServices.generateToken(
                data.name,data.email,result.data?.id || '', data.isEmailVerified || false, data.profileImage 
            )

            if(!genToken.success || !genToken.token){
                throw Error(genToken.message)
            }

            await this.userServices.attachTokenToRes(res,genToken.token)

            res.json({
                success:true,
                message:result.message,
                data:{
                    token:genToken.token,
                    user:{
                        id: result.data?.id,
                        name:data.name,
                        email:data.email,
                        isEmailVerified: result.data?.isEmailVerified || false,
                        profileImage: result.data?.profileImage || ''
                    }
                }
            })
        } catch (error:any) {
            console.log(error)
            res.json({success:false,message:error.message || 'Internal Server Error'}).status(500)
        }
    }

    loginUser = async(req:Request,res:Response)=>{
        try {
            const body = req.body
            const {success,data,error} = userLoginRequestSchema.safeParse(body)

            if(!success || !data){
                res.json({
                    success:false, message:error.message
                })
                return
            }

            const isUserExist = await this.userServices.getUserByEmail(data.email);

            if(!isUserExist.success || !isUserExist.data){
                res.json({
                    success:false,message:'User not found please register first.'
                }).status(400)
                return
            } 

            const isPasswordCorrect = await this.userServices.comparePassword(data.password,isUserExist.data?.password || '');

            if(!isPasswordCorrect.success){
                res.json({
                    success:false,
                    message:'Invalid Credential'
                })
                return
            }

            const genToken = await this.userServices.generateToken(isUserExist.data.name,isUserExist.data.email,isUserExist.data.id, isUserExist.data.isEmailVerified || false, isUserExist.data.profileImage || '');

            res.json({
                success:true,
                message:'User is logged in successfully',
                data:{
                    token:genToken.token,
                    user:{
                        id:isUserExist.data.id,
                        name:isUserExist.data.name,
                        email:isUserExist.data.email,
                        isEmailVerified: isUserExist.data.isEmailVerified || false,
                        profileImage: isUserExist.data.profileImage || ''
                    }
                }
            })
            return
        } catch (error:any) {
            res.json({success:false,message:error.message || 'Internal Server Error'}).status(500)
        }
    }

    googleLogin = async(req:Request,res:Response)=>{
        try {
            const body = req.body
            console.log('Google Login Hit', body)
            
            const token = body.token

            if(!token){
                res.json({success:false,message:'Token is required'}).status(400)
                return
            }

            const googleUser = await this.userServices.verifyGoogleToken(token);

            if(!googleUser.success || !googleUser.data){
                res.json({success:false,message:'Invalid Google Token'}).status(400)
                return
            }

            // Check if user already exists
            let user = await this.userServices.getUserByEmail(googleUser.data.email!);

            if(!user.success){
                // Register new user
                user = await this.userServices.addUserToDb({
                    name: googleUser.data.name || 'No Name',
                    email: googleUser.data.email || '',
                    isEmailVerified: googleUser.data.email_verified || false,
                    profileImage: googleUser.data.picture || ''
                })

            }
            if(!user?.success){
                throw Error(user.message)
            }

            const genToken = await this.userServices.generateToken(
                googleUser.data.name || 'No Name',
                googleUser.data.email || '',
                user.data?.id || '',
                user.data?.isEmailVerified || false,
                user.data?.profileImage || ''
            )

            res.json({
                success:true,
                message:'User is logged in successfully',
                data:{
                    token:genToken.token,
                    user:{
                        name:googleUser.data.name || 'No Name',
                        email:googleUser.data.email || '',
                        isEmailVerified: user.data?.isEmailVerified || false,
                        profileImage: user.data?.profileImage || ''
                    }
                }
            })

        } catch (error:any) {
            res.json({success:false,message:error.message || 'Internal Server Error'}).status(500)
        }
    }

    googleCallback = async(req:Request,res:Response)=>{
        try {
            console.log('Google Callback Hit')
            const body = req.body
            res.json({success:true,message:'Google Callback Hit', data: body}).status(200)
        } catch (error:any) {
            res.json({success:false,message:error.message || 'Internal Server Error'}).status(500)
        }
    }
}
