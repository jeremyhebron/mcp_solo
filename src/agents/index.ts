import OpenAI from "openai";
import { Agent } from "../lib/agent.ts";
import getWeather from "../tools/getWeather.ts";

const agent = new Agent({
  client: new OpenAI({
    baseURL: "http://localhost:11434/v1",
    apiKey: "no key",
  }),
  role: "you are a helpful assistant",
  id: "General Purpose",
  model: "gemma4:latest",
  localTools: { getWeather },
});

export default agent;
