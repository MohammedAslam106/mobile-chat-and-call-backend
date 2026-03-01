import { S3Client, PutObjectCommand, GetObjectCommand} from '@aws-sdk/client-s3'

export class UploadService{
    private s3Client: S3Client
    constructor(){
        this.s3Client = new S3Client({
            region:process.env.AWS_S3_REGION,
            credentials:{
                accessKeyId:process.env.AWS_S3_ACCESS_KEY_ID!,
                secretAccessKey:process.env.AWS_S3_SECRETE_ACCESS_KEY!
            }
        })
    }

    async uploadFile(buffer:Buffer, key:string, mimeType:string){
        try {
            const putCommand = new PutObjectCommand({
                Bucket:process.env.AWS_S3_BUCKET_NAME!,
                Key:key,
                Body: buffer,
                ContentType: mimeType,
                ACL:'public-read'
            })

            await this.s3Client.send(putCommand);

            return {url: `https://s3.${process.env.AWS_S3_REGION}.amazonaws.com/${process.env.AWS_S3_BUCKET_NAME}/${key}`, success:true, message:'Image uploaded successfully'}
        } catch (error:any) {
            throw Error(error.message || "Something went wrong.")
        }
    }
}

export const uploadService = new UploadService();