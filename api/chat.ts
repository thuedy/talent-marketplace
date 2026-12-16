import { answerHostedChat } from '../server/hostedChat.ts';

export function POST(request: Request): Promise<Response> {
  return answerHostedChat(request, { apiKey: process.env.OPENROUTER_API_KEY, model: process.env.OPENROUTER_MODEL });
}
