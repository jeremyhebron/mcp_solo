import z, { string } from "zod";
import { LocalTool } from "../lib/tool.ts";

const getWeather = new LocalTool({
  name: "get_weather",
  description: "fetches the weather",
  inputZodSchema: z.object({
    location: z.string(),
  }),
  outputZodSchema: z.object({
    weather: z.string(),
  }),
  async execute(input) {
    return {
      weather: "It is 100 degrees.",
    };
  },
});

export default getWeather;
