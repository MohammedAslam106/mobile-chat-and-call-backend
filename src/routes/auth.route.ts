import {Router} from 'express'
import { Request, Response } from "express";
import { UserControllers } from '../controllers/user.controller';


const router = Router()
const userController = new UserControllers()

router.post('/register',userController.registerNewUser)

router.post('/login',userController.loginUser)

router.post('/google-callback',userController.googleCallback)

router.post('/google-login', userController.googleLogin)


export default router;