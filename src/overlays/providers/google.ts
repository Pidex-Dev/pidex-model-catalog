import type { ModelFactsPatch, ProviderOverlay, ReasoningOption } from '../../schema/catalog'

const OPENAI_COMPAT_URL = 'https://generativelanguage.googleapis.com/v1beta/openai'
const MEDIUM_FIRST: ReasoningOption[] = [
  { type: 'effort', values: ['medium', 'low', 'high'], default: 'medium' },
]
const HIGH_FIRST: ReasoningOption[] = [
  { type: 'effort', values: ['high', 'low', 'medium', 'xhigh'], default: 'high' },
]

// Pi 0.99.2 treats Gemini 4 as budget-based on its native Google adapter.
const gemini4Compat: ModelFactsPatch = {
  pi_api: 'openai-completions',
  base_url: OPENAI_COMPAT_URL,
  compat: { supportsReasoningEffort: true },
  thinking_level_map: {
    off: null,
    minimal: 'low',
    low: 'low',
    medium: 'medium',
    high: 'high',
    xhigh: null,
    max: null,
  },
}

const gemini4Medium: ModelFactsPatch = {
  ...gemini4Compat,
  reasoning_options: MEDIUM_FIRST,
  // Standard rates from 2026-12-01. https://aistudio.google.com/docs/pricing
  cost: { input: 4, input_audio: 4, output: 20, cache_read: 0.2 },
}

const gemini4High: ModelFactsPatch = {
  ...gemini4Compat,
  reasoning_options: HIGH_FIRST,
  thinking_level_map: { ...gemini4Compat.thinking_level_map, xhigh: 'xhigh' },
}

export const googleApiOverlay: ProviderOverlay = {
  providerId: 'google',
  models: {
    'gemini-4-argon': gemini4Medium,
    'gemini-4-carbon': gemini4Medium,
    'gemini-4-hydrogen': gemini4High,
    'gemini-4-neon': gemini4High,
    'gemini-3.8-flash': { reasoning_options: MEDIUM_FIRST },
  },
}
