import type OpenAI from "openai";
import type {
  ChatCompletion,
  ChatCompletionMessageParam,
} from "openai/resources";
import type { LocalTool } from "./tool.ts";
import { json } from "zod";

export class Agent {
  id: string;
  role: string;
  client: OpenAI;
  model: string;
  messages: ChatCompletionMessageParam[];
  localTools: Record<string, LocalTool<any, any>>;

  constructor(args: {
    id: string;
    role: string;
    client: OpenAI;
    model: string;
    localTools: Record<string, LocalTool<any, any>>;
  }) {
    this.id = args.id;
    this.role = args.role;
    this.client = args.client;
    this.messages = [
      {
        role: "system",
        content: this.role,
      },
    ];
    this.model = args.model;
    this.localTools = args.localTools;
  }

  async start({ prompt, maxSteps }: { prompt: string; maxSteps: number }) {
    this.messages.push({
      role: "user",
      content: prompt,
    });

    for (let i = 0; i < maxSteps; i++) {
      const { finalReponse, toolCalls } = await this.streamCompletion();
      if (toolCalls.size > 0) {
        this.messages.push({
          role: "assistant",
          tool_calls: toolCalls.values().toArray(),
        });
        for (const toolCall of toolCalls.values()) {
          const tool = Object.values(this.localTools).find(
            (localTool) => localTool.name === toolCall.function.name,
          );
          const parsedArgs = JSON.parse(toolCall.function.arguments);
          const result = await tool?.execute(parsedArgs);
          this.messages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content:
              result instanceof Error
                ? `Error: ${result.message}`
                : JSON.stringify(result),
          });
        }
      } else if (finalReponse) {
        this.messages.push({
          role: "assistant",
          content: finalReponse,
        });
        return finalReponse;
      }
    }
  }

  private async streamCompletion() {
    const stream = await this.client.chat.completions.create({
      messages: this.messages,
      model: this.model,
      stream: true,
      tools: Object.values(this.localTools).map(
        (localTool) => localTool.definition,
      ),
    });

    let finalReponse = "";
    let toolCalls = new Map();

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta;

      if (delta?.tool_calls) {
        for (const toolCallDelta of delta.tool_calls) {
          const cachedToolCall = toolCalls.get(toolCallDelta.index) || {
            id: toolCallDelta.id,
            index: toolCallDelta.index,
            function: {
              name: toolCallDelta.function?.name ?? "",
              arguments: "",
            },
          };
          cachedToolCall.function.arguments +=
            toolCallDelta.function?.arguments || "";

          toolCalls.set(toolCallDelta.index, cachedToolCall);
        }
      }
      if (delta?.content) {
        finalReponse += delta.content;
      }
    }
    console.log(toolCalls);
    return { finalReponse, toolCalls };
  }
}
