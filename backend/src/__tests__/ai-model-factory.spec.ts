import { describe, expect, it } from 'vitest';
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

    delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    delete process.env.OPENAI_API_KEY;
  });
});
