import { Injectable } from '@nestjs/common';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import type { LanguageModelV1 } from 'ai';
import type { AiProviderId } from '@rango/shared';

@Injectable()
export class ModelFactoryService {
  hasApiKey(provider: AiProviderId): boolean {
    switch (provider) {
      case 'google':
        return Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY);
      case 'openai':
        return Boolean(process.env.OPENAI_API_KEY);
      case 'groq':
        return Boolean(process.env.GROQ_API_KEY);
      case 'openrouter':
        return Boolean(process.env.OPENROUTER_API_KEY);
      default:
        return false;
    }
  }

  createModel(provider: AiProviderId, modelId: string): LanguageModelV1 | null {
    if (!this.hasApiKey(provider)) {
      return null;
    }

    switch (provider) {
      case 'google': {
        const google = createGoogleGenerativeAI({
          apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
        });
        return google(modelId || 'gemini-2.5-flash-lite');
      }
      case 'openai': {
        const openai = createOpenAI({
          apiKey: process.env.OPENAI_API_KEY,
        });
        return openai(modelId || 'gpt-4o-mini');
      }
      case 'groq': {
        const groq = createOpenAICompatible({
          name: 'groq',
          baseURL: 'https://api.groq.com/openai/v1',
          headers: {
            Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          },
        });
        return groq(modelId || 'llama-3.3-70b-versatile');
      }
      case 'openrouter': {
        const openrouter = createOpenAICompatible({
          name: 'openrouter',
          baseURL: 'https://openrouter.ai/api/v1',
          headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          },
        });
        return openrouter(modelId || 'google/gemini-2.5-flash-lite');
      }
      default:
        return null;
    }
  }
}
