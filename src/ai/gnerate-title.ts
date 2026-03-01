import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

const llm = new ChatGoogleGenerativeAI({
    model:'models/gemini-flash-lite-latest',
    apiKey:process.env.GEMINI_API_KEY,
    temperature:0.3
})


export async function generateTitle(query:string){
    try {
    const prompt = `You are a helpful assistant that generates a simple title for the given query.`;

    console.log('Generating the title...');

    // const response = await llm.invoke(prompt)

    const response = await llm.invoke([{role:'system',content:prompt},{role:'user',content:query}])

    return response.content
    } catch (error:any) {
        console.error(error);
        throw Error(error.message || 'Something went wrong during title generation.')
    }
}
