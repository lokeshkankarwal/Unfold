import 'server-only';
import OpenAI from 'openai';
let client: OpenAI | undefined;
export function openai() { return client ??= new OpenAI({apiKey:process.env.OPENAI_API_KEY,maxRetries:0,timeout:25000}); }
