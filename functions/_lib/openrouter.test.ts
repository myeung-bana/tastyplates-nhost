import { afterEach, describe, expect, it } from 'vitest'

import { buildChatBody, MAX_FALLBACK_MODELS, openRouterConfig, OpenRouterConfigError, parseModelList } from './openrouter'

const LIST = 'google/gemini-3.1-flash-lite,anthropic/claude-haiku-5.5,openai/gpt-4.1-mini'
const env = { ...process.env }
afterEach(() => {
  process.env = { ...env }
})

describe('parseModelList', () => {
  it('keeps priority order and trims, de-duplicates and ignores empty parts', () => {
    expect(parseModelList(LIST)).toEqual(['google/gemini-3.1-flash-lite', 'anthropic/claude-haiku-5.5', 'openai/gpt-4.1-mini'])
    expect(parseModelList(' a/x , b/y,,a/x ')).toEqual(['a/x', 'b/y'])
    expect(parseModelList('')).toEqual([])
    expect(parseModelList(undefined)).toEqual([])
  })
})

describe('openRouterConfig', () => {
  it('reads the fallback list and caps it', () => {
    process.env.OPENROUTER_API_KEY = 'test-key'
    process.env.OPENROUTER_MODEL = `${LIST},extra/model`
    expect(openRouterConfig().models).toHaveLength(MAX_FALLBACK_MODELS)
    expect(openRouterConfig().models[0]).toBe('google/gemini-3.1-flash-lite')
  })

  it('throws a config error when the model or key is missing', () => {
    process.env.OPENROUTER_API_KEY = 'test-key'
    process.env.OPENROUTER_MODEL = ' , '
    expect(() => openRouterConfig()).toThrow(OpenRouterConfigError)
    process.env.OPENROUTER_MODEL = LIST
    delete process.env.OPENROUTER_API_KEY
    expect(() => openRouterConfig()).toThrow(OpenRouterConfigError)
  })
})

describe('buildChatBody', () => {
  const messages = [{ role: 'user' as const, content: 'hi' }]
  it('sends `models` for a fallback list and `model` for a single id', () => {
    expect(buildChatBody(parseModelList(LIST), messages)).toMatchObject({ models: parseModelList(LIST) })
    expect(buildChatBody(parseModelList(LIST), messages)).not.toHaveProperty('model')
    expect(buildChatBody(['a/x'], messages)).toMatchObject({ model: 'a/x' })
    expect(buildChatBody(['a/x'], messages)).not.toHaveProperty('models')
  })
})
