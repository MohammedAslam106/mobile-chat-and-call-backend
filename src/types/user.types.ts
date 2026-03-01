import z from "zod";

export const userRegisterRequestSchema = z.object({
    name:z.string().min(3,{error:'The name should at least have 3 characters.'}),
    email:z.email({error:'Please provide the valid email'}),
    password:z.string().refine((arg)=>arg.length>4,{error:'Please add a valid password.'}).optional(),
    isEmailVerified:z.boolean().optional(),
    profileImage:z.string().optional()
})

export type userRegisterRequestType = z.infer<typeof userRegisterRequestSchema>

export const userRegisterResponseSchema = z.object({
    success:z.boolean(),
    message:z.string(),
    data:z.object({
        token:z.string(),
        user:z.object({
            name:z.string(),
            email:z.email(),
            isEmailVerified:z.boolean(),
            profileImage:z.string().optional()
        })
    })
})

export type userRegisterResponseType = z.infer<typeof userRegisterResponseSchema>


export const userLoginRequestSchema = z.object({
    email:z.email({error:'Please provide the valid email'}),
    password:z.string().refine((arg)=>arg.length>4,{error:'Please add a valid password.'})
})

export type userLoginRequestType = z.infer<typeof userLoginRequestSchema>

export const userLoginResponseSchema = z.object({
    success:z.boolean(),
    message:z.string(),
    data:z.object({
        token:z.string(),
        user:z.object({
            name:z.string(),
            email:z.email()
        })
    })
})

export type userLoginResponseType = z.infer<typeof userLoginResponseSchema>

export const userDataSchema = z.object({
    id:z.uuid(),
    name:z.string().min(3,{error:'The name should at least have 3 characters.'}),
    email:z.email({error:'Please provide the valid email'}),
    isEmailVerified: z.boolean(),
    profileImage: z.string()
})

export type userDataType = z.infer<typeof userDataSchema>
