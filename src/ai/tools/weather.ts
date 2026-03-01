import {tool} from '@langchain/core/tools'
import z from 'zod'


export const weatherTool = tool(
    async function (input){
        try {
            console.log('=====================Weather Tool Called========================')
            const {city} = input as {city:string};
            const response = await fetch(`https://api.weatherapi.com/v1/current.json?key=${process.env.WEATHER_API_KEY}&q=${city}&aqi=no`);

            console.log("Response Status", response.statusText, response.status)

            if(response.ok){
                const result = await response.json() as any

                // console.log('Response', result)
                return JSON.stringify(result)
            }else if(response.status==400){
                return 'No matching location found. Please provide the proper city name.'
            }else{
                throw Error(response.statusText || 'Something Went Wrong')
            }
        } catch (error:any) {
            console.error('Error In Weather Tool', error);
            throw Error(error.message)
        }
    },
    {
        name:'weather_tool',
        description:'Tool for getting the weather of a given city',
        schema: z.object({
            city: z.string().describe('The name of the city for find the weather of.')
        })
    }
)

