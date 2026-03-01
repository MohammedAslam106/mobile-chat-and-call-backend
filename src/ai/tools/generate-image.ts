
import { tool } from '@langchain/core/tools'
import { z } from 'zod'
import { GoogleGenAI, } from '@google/genai'
import { OpenAI } from 'openai';
import { uploadService } from '../../services/upload.service';

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
})

export const imageGenerationTool = tool(
    async (input) => {
        try {
            const { prompt } = input as { prompt: string };
            console.log(`Attempting to generate image with prompt: "${prompt}"`);

            // const genAI = new GoogleGenAI({apiKey:process.env.GEMINI_API_KEY_FOR_IMG_GEN!});

            // const listModels = await genAI.models.list()

            // const models = listModels;

            // console.log("models", models);

            // const imgGenModel = await genAI.models.generateImages({
            //     model:'models/gemini-2.5-flash-image',
            //     prompt:prompt,
            //     config:{
            //         numberOfImages:1
            //     }
            // })

            // const generatedImage = imgGenModel.generatedImages ? imgGenModel.generatedImages[0] : undefined;

            const response = await openai.images.generate({
                model: "gpt-image-1", // Or "dall-e-2" for older models
                prompt: prompt,
                n: 1, // Number of images to generate
                size: "1024x1024", // Image size
                
                // quality: "auto", // or "hd" for higher quality
            });
            const imageBase64 = response.data?.[0].b64_json;

            if (!imageBase64) {
                throw new Error('Image generation failed, no image data returned.');
            }

            const imgBuffer = Buffer.from(imageBase64, 'base64');

            const imageUrl = await uploadService.uploadFile(imgBuffer, `${crypto.randomUUID()}.jpeg`, 'image/jpeg')

            console.log('Image Upload Response:', imageUrl);

            return { success: true, message: 'Image generated successfully', generatedImage:imageUrl.url }

        } catch (error: any) {
            console.error('Error in image generation tool:', error);

            throw Error(error.message || 'Something Went Wrong.')
        }
    },
    {
        name: 'image_generation',
        description: 'Tool for generating the images.',
        schema: z.object({
            prompt: z.string().min(3, { message: 'Please provide a valid prompt with at least 3 characters' }).describe('Prompt for image generation.')
        })
    }
)
