import { createInterface } from "node:readline/promises";
import agent from "./agents/index.ts";

const rl = createInterface({
  input: process.stdin,
  output: process.stdout,
});

let isShuttingDown = false;

function shutDown() {
  if (isShuttingDown) return;
  isShuttingDown = true;
  rl.close();
  process.exit(0);
}

rl.on("close", () => {
  rl.close();
  process.exit(0);
});

rl.on("SIGINT", shutDown);

process.on("SIGINT", shutDown);
process.on("SIGTERM", shutDown);

while (!isShuttingDown) {
  const prompt = await rl.question("Prompt: ");

  agent.messages.push({
    role: "user",
    content: prompt,
  });

  const finalReponse = await agent.start({
    prompt: prompt,
    maxSteps: 10,
  });

  console.log(finalReponse);
}
