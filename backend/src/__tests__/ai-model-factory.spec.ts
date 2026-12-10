import { describe, expect, it } from 'vitest';
import { FALLBACK_HOME_FEED } from '@rango/shared';
import { AiService } from '../ai/ai.service.js';
import { ModelFactoryService } from '../ai/model-factory.service.js';

describe('ModelFactoryService', () => {
  it('returns null gracefully when provider API key is missing', () => {
    delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    const factory = new ModelFactoryService();
    expect(factory.hasApiKey('google')).toBe(false);
    expect(factory.createModel('google', 'gemini-2.5-flash-lite')).toBeNull();
  });

  it('instantiates a model when provider API key is present and supports switching providers', () => {
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = 'test-key';
    process.env.OPENAI_API_KEY = 'test-openai';
    const factory = new ModelFactoryService();

    const googleModel = factory.createModel('google', 'gemini-2.5-flash-lite');
    const openaiModel = factory.createModel('openai', 'gpt-4o-mini');

    expect(googleModel).not.toBeNull();
    expect(openaiModel).not.toBeNull();

    const chain = factory.resolveModelChain({
      provider: 'google',
      model: 'gemini-2.5-flash-lite',
      fallback_provider: 'openai',
      fallback_model: 'gpt-4o-mini',
    });
    expect(chain).toHaveLength(2);
    expect(chain[0].isFallback).toBe(false);
    expect(chain[1].isFallback).toBe(true);

    delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    delete process.env.OPENAI_API_KEY;
  });

  it('enforces daily user quota cleanly in AiService', () => {
    const fakeSupabase = {} as any;
    const fakeCatalog = { getHomeFeed: async () => FALLBACK_HOME_FEED } as any;
    const aiService = new AiService(fakeSupabase, fakeCatalog, new ModelFactoryService());

    const first = aiService.checkAndConsumeDailyQuota('user-42', 2);
    const second = aiService.checkAndConsumeDailyQuota('user-42', 2);
    const third = aiService.checkAndConsumeDailyQuota('user-42', 2);

    expect(first).toEqual({ allowed: true, remaining: 1 });
    expect(second).toEqual({ allowed: true, remaining: 0 });
    expect(third).toEqual({ allowed: false, remaining: 0 });
  });
});
