import {PostgresSaver} from '@langchain/langgraph-checkpoint-postgres'
import {StateGraph, Annotation} from '@langchain/langgraph'
import { AIMessage, BaseMessage, ToolMessage } from '@langchain/core/messages'
import { ChatGoogleGenerativeAI } from '@langchain/google-genai'
import { weatherTool } from './tools/weather'
import { imageGenerationTool } from './tools/generate-image'
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { ChatPromptTemplate, MessagesPlaceholder } from "@langchain/core/prompts";

const State = Annotation.Root({
    toolRes: Annotation<Array<{toolName:String, result:String}>>({
        reducer: (a,b) => a.concat(b)
    }),
    isToolRes: Annotation<Boolean>,
    messages: Annotation<BaseMessage[]>({
        reducer:(a,b)=>a.concat(b)
    })
})

const checkpointer =  PostgresSaver.fromConnString(process.env.DATABASE_URL!);

checkpointer.setup();

const tools = [
    weatherTool,
    imageGenerationTool
]

const llm = new ChatGoogleGenerativeAI({
    // model:'models/gemini-flash-lite-latest',
    model: 'gemini-2.5-flash',
    // model:'gemini-2.5-pro',
    apiKey:process.env.GEMINI_API_KEY,
    temperature:0.3
});

const toolNodes = new ToolNode(tools)

async function chatbotNode (state:typeof State.State):Promise<typeof State.State>{
    try {

        const promptTemplate = ChatPromptTemplate.fromMessages([
            {
                role:'system',
                content:` You are a helpful assistant, who have access to certain tools. When ever there is a need of tool call the tool to get the correct answer. When ever there is not need of tool call just return the text response. 

                If you are calling the tool then return the summary of the tool response. Other wise generate the possible response for the users message.
                
                available_tools:{available_tools}
                `  
            },
            new MessagesPlaceholder('messages')
        ])

        console.log("Attachments:",state.messages[0].additional_kwargs.attachments);

        const formatedPrompt = await promptTemplate.formatMessages({
            available_tools: tools.map(t=>t.name).join(', '),
            messages: state.messages,
        })

        const llmWithBindTools = llm.bindTools(tools);

        const res = (await llmWithBindTools.invoke(formatedPrompt));

        const currentLastMessage = state.messages[state.messages.length - 1];

        // console.log('Message TYPE', currentLastMessage.getType())

        if(currentLastMessage.getType() === 'tool'){
            const lastAIMessage = currentLastMessage as ToolMessage ;

            // console.log('Tool Res', lastAIMessage);
            
            return {
                isToolRes:true, 
                toolRes:[{toolName: lastAIMessage.name || 'undefined',result:JSON.stringify(lastAIMessage.content)}],
                messages:[res]
            }
        }
    
        return {isToolRes:state.isToolRes, toolRes:state.toolRes, messages:[res]};
        
    } catch (error:any) {
        throw Error(error.message || "Something Went Wrong!");
    }
}

function shouldContinueOrNot(state:typeof State.State){
    const lastMessage = state.messages[state.messages.length-1] as AIMessage;

    if(lastMessage.tool_calls?.length){
        return "tools"
    }

    // console.log("Final Res", state);

    return '__end__'
}

export const graph = new StateGraph(State)
.addNode('chatbotNode',chatbotNode)
.addNode('tools', toolNodes)
.addEdge('__start__','chatbotNode')
.addConditionalEdges('chatbotNode', shouldContinueOrNot)
.addEdge('tools','chatbotNode')
.compile({
    checkpointer
})