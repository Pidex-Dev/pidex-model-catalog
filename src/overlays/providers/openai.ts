import type { ModelFactsPatch, ProviderOverlay } from '../../schema/catalog'

const API_BASE_URL = 'https://api.openai.com/v1'
const CODEX_BASE_URL = 'https://chatgpt.com/backend-api'
const MEDIUM_FIRST = ['medium', 'low', 'high', 'xhigh', 'max']
const LOW_FIRST = ['low', 'medium', 'high', 'xhigh', 'max']

// The API guide recommends medium for GPT-6.2 without specifying an omitted effort.
const gpt62Api: ModelFactsPatch = {
  pi_api: 'openai-responses',
  base_url: API_BASE_URL,
  reasoning_options: [{ type: 'effort', values: MEDIUM_FIRST }],
  thinking_level_map: {
    off: null,
    minimal: null,
    low: 'low',
    medium: 'medium',
    high: 'high',
    xhigh: 'xhigh',
    max: 'max',
  },
}

const optionalApiReasoning: ModelFactsPatch = {
  reasoning_options: [{ type: 'effort', values: [...MEDIUM_FIRST, 'none'], default: 'medium' }],
  thinking_level_map: { ...gpt62Api.thinking_level_map, off: 'none' },
}

export const openaiApiOverlay: ProviderOverlay = {
  providerId: 'openai',
  models: {
    'gpt-6.2-astra': gpt62Api,
    'gpt-6.2-sol': gpt62Api,
    'gpt-6.1-terra': { ...gpt62Api, ...optionalApiReasoning },
    'gpt-6-luna': optionalApiReasoning,
  },
}

// The Codex client catalog lists Ultra as a client mode. Send only single-model efforts.
// https://github.com/openai/codex/blob/6c0cee502d215e5df2dd9a303cf2e252229c9e12/codex-rs/models-manager/models.json
function codexModel(id: string, name: string, context: number, effort: 'low' | 'medium'): ModelFactsPatch {
  return {
    canonical_model_id: `openai/${id}`,
    name,
    pi_api: 'openai-codex-responses',
    base_url: CODEX_BASE_URL,
    limit: { context, input: context, output: 128_000 },
    modalities: { input: ['text', 'image'], output: ['text'] },
    reasoning: true,
    tool_call: true,
    reasoning_options: [
      { type: 'effort', values: effort === 'low' ? LOW_FIRST : MEDIUM_FIRST, default: effort },
    ],
    thinking_level_map: { ...gpt62Api.thinking_level_map, minimal: 'low' },
  }
}

export const openaiCodexOverlay: ProviderOverlay = {
  providerId: 'openai-codex',
  excludeModels: ['gpt-5.3-codex-spark', 'gpt-5.4', 'gpt-5.4-mini', 'gpt-5.5'],
  models: {
    'gpt-6.2-astra': codexModel('gpt-6.2-astra', 'GPT-6.2 Astra', 272_000, 'low'),
    'gpt-6.2-sol': codexModel('gpt-6.2-sol', 'GPT-6.2 Sol', 500_000, 'low'),
    'gpt-6.1-terra': codexModel('gpt-6.1-terra', 'GPT-6.1 Terra', 500_000, 'low'),
    'gpt-6.1-sol': codexModel('gpt-6.1-sol', 'GPT-6.1 Sol', 500_000, 'low'),
    'gpt-6-astra': codexModel('gpt-6-astra', 'GPT-6 Astra', 272_000, 'low'),
    'gpt-6-sol': codexModel('gpt-6-sol', 'GPT-6 Sol', 272_000, 'medium'),
    'gpt-6-luna': codexModel('gpt-6-luna', 'GPT-6 Luna', 272_000, 'medium'),
  },
}
