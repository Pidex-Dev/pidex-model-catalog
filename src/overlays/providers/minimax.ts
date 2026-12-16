import type { ModelFactsPatch, ProviderOverlay } from '../../schema/catalog'
import { withFlatPricing } from '../../schedules/helpers'
import { FLAT_CNY, FLAT_USD } from '../../schedules/templates'

const MINIMAX_MULTIMODAL_MODALITIES = {
  input: ['text', 'image', 'video'],
  output: ['text'],
}

const MINIMAX_M3_LIMIT = {
  context: 1_000_000,
  output: 524_288,
}

// Pidex selects the first value when no variant is set. Omit thinking so each protocol uses its default.
export const minimaxM3OptionSpecs = {
  reasoningLevel: {
    values: ['default', 'disabled', 'enabled'],
    map: `reasoningLevel == "default"
      ? {}
      : {"thinking": {"type": reasoningLevel == "disabled" ? "disabled" : "adaptive"}}`,
  },
}

const MINIMAX_M31_FLASH_COMPAT = {
  forceAdaptiveThinking: true,
} as const

const MINIMAX_M31_FLASH_THINKING_LEVEL_MAP = {
  off: null,
  minimal: null,
  low: 'low',
  medium: 'medium',
  high: 'high',
  xhigh: 'xhigh',
  max: 'max',
} as const

const minimaxM4 = (id: 'MiniMax-M4' | 'MiniMax-M4-Highspeed', baseUrl: string): ModelFactsPatch => ({
  canonical_model_id: `minimax/${id}`,
  pi_api: 'anthropic-messages',
  base_url: baseUrl,
  compat: MINIMAX_M31_FLASH_COMPAT,
  thinking_level_map: MINIMAX_M31_FLASH_THINKING_LEVEL_MAP,
  limit: { context: 1_000_000, output: 262_144 },
  modalities: MINIMAX_MULTIMODAL_MODALITIES,
  reasoning: true,
  tool_call: true,
  interleaved: { field: 'reasoning_content' },
  reasoning_options: [
    { type: 'effort', values: ['max', 'low', 'medium', 'high', 'xhigh'], default: 'max' },
  ],
})

/**
 * MiniMax official pricing, modalities & thinking modes (CN & Global).
 * Sources:
 * - https://platform.minimax.cn/docs/pricing/overview (minimax-cn, CNY)
 * - https://platform.minimax.io/docs/pricing/overview (minimax, USD)
 * - https://platform.minimax.io/docs/api-reference/text-anthropic-api
 * - https://platform.minimax.io/docs/api-reference/text-openai-api
 *
 * Conventions:
 * - The retired M2.7 series is filtered out in sync-upstream.ts.
 * - Both M3 and M3.1-Flash natively support text/image/video inputs, 1M context, 512K (524,288)
 *   max output tokens, and interleaved thinking (`reasoning_content` on OpenAI-compatible APIs).
 * - M3.1-Flash uses always-on adaptive thinking (`output_config.effort` / `reasoning_effort`:
 *   `low`/`medium`/`high`/`xhigh`/`max`, default `max`); disabling thinking returns HTTP 400.
 */
export const minimaxCnOverlay: ProviderOverlay = {
  providerId: 'minimax-cn',
  endpoints: ['https://api.minimaxi.com/v1', 'https://api.minimaxi.com/anthropic'],
  protocolEndpoints: {
    'anthropic-messages': 'https://api.minimax.cn/anthropic',
    'openai-completions': 'https://api.minimax.cn/v1',
    'openai-responses': 'https://api.minimax.cn/v1',
  },
  models: {
    'MiniMax-M4': {
      ...minimaxM4('MiniMax-M4', 'https://api.minimax.cn/anthropic'),
      name: 'MiniMax M4',
      pricing: withFlatPricing(FLAT_CNY, { input: 5, output: 20, cacheRead: 0.3, cacheWrite: null }),
    },
    'MiniMax-M4-Highspeed': {
      ...minimaxM4('MiniMax-M4-Highspeed', 'https://api.minimax.cn/anthropic'),
      name: 'MiniMax M4 Highspeed',
      pricing: withFlatPricing(FLAT_CNY, { input: 10, output: 40, cacheRead: 0.6, cacheWrite: null }),
    },
    'MiniMax-M3.1-Flash': {
      pi_api: 'anthropic-messages',
      base_url: 'https://api.minimax.cn/anthropic',
      compat: { ...MINIMAX_M31_FLASH_COMPAT },
      thinking_level_map: { ...MINIMAX_M31_FLASH_THINKING_LEVEL_MAP },
      limit: MINIMAX_M3_LIMIT,
      modalities: MINIMAX_MULTIMODAL_MODALITIES,
      reasoning: true,
      interleaved: { field: 'reasoning_content' },
      reasoning_options: [
        { type: 'effort', values: ['max', 'low', 'medium', 'high', 'xhigh'], default: 'max' },
      ],
      pricing: withFlatPricing(FLAT_CNY, {
        input: 1,
        output: 4,
        cacheRead: 0.1,
        cacheWrite: 0,
      }),
    },
    'MiniMax-M3': {
      base_url: 'https://api.minimax.cn/anthropic',
      limit: MINIMAX_M3_LIMIT,
      modalities: MINIMAX_MULTIMODAL_MODALITIES,
      reasoning: true,
      interleaved: { field: 'reasoning_content' },
      reasoning_options: [{ type: 'toggle' }],
      option_specs: minimaxM3OptionSpecs,
      pricing: withFlatPricing(FLAT_CNY, {
        input: 2.1,
        output: 8.4,
        cacheRead: 0.42,
        cacheWrite: 0,
        tiers: [
          {
            inputTokensAbove: 512_000,
            input: 4.2,
            output: 16.8,
            cacheRead: 0.84,
            cacheWrite: 0,
          },
        ],
      }),
    },
  },
}

export const minimaxOverlay: ProviderOverlay = {
  providerId: 'minimax',
  protocolEndpoints: {
    'anthropic-messages': 'https://api.minimax.io/anthropic',
    'openai-completions': 'https://api.minimax.io/v1',
    'openai-responses': 'https://api.minimax.io/v1',
  },
  models: {
    'MiniMax-M4': {
      ...minimaxM4('MiniMax-M4', 'https://api.minimax.io/anthropic'),
      name: 'MiniMax M4',
      pricing: withFlatPricing(FLAT_USD, { input: 0.8, output: 3.1, cacheRead: 0.05, cacheWrite: null }),
    },
    'MiniMax-M4-Highspeed': {
      ...minimaxM4('MiniMax-M4-Highspeed', 'https://api.minimax.io/anthropic'),
      name: 'MiniMax M4 Highspeed',
      pricing: withFlatPricing(FLAT_USD, { input: 1.6, output: 6.2, cacheRead: 0.1, cacheWrite: null }),
    },
    'MiniMax-M3.1-Flash': {
      pi_api: 'anthropic-messages',
      base_url: 'https://api.minimax.io/anthropic',
      compat: { ...MINIMAX_M31_FLASH_COMPAT },
      thinking_level_map: { ...MINIMAX_M31_FLASH_THINKING_LEVEL_MAP },
      limit: MINIMAX_M3_LIMIT,
      modalities: MINIMAX_MULTIMODAL_MODALITIES,
      reasoning: true,
      interleaved: { field: 'reasoning_content' },
      reasoning_options: [
        { type: 'effort', values: ['max', 'low', 'medium', 'high', 'xhigh'], default: 'max' },
      ],
      pricing: withFlatPricing(FLAT_USD, {
        input: 0.15,
        output: 0.6,
        cacheRead: 0.015,
        cacheWrite: 0,
      }),
    },
    'MiniMax-M3': {
      limit: MINIMAX_M3_LIMIT,
      modalities: MINIMAX_MULTIMODAL_MODALITIES,
      reasoning: true,
      interleaved: { field: 'reasoning_content' },
      reasoning_options: [{ type: 'toggle' }],
      option_specs: minimaxM3OptionSpecs,
      pricing: withFlatPricing(FLAT_USD, {
        input: 0.3,
        output: 1.2,
        cacheRead: 0.06,
        cacheWrite: 0,
        tiers: [
          {
            inputTokensAbove: 512_000,
            input: 0.6,
            output: 2.4,
            cacheRead: 0.12,
            cacheWrite: 0,
          },
        ],
      }),
    },
  },
}
