import type { ModelFactsPatch, ProviderOverlay } from '../../schema/catalog'
import { withFlatPricing } from '../../schedules/helpers'
import { FLAT_USD } from '../../schedules/templates'

const GROK_HIGH_DEFAULT: ModelFactsPatch = {
  reasoning_options: [{ type: 'effort', values: ['high', 'low', 'medium', 'xhigh'], default: 'high' }],
}

export const xaiApiOverlay: ProviderOverlay = {
  providerId: 'xai',
  models: {
    'grok-4.7': GROK_HIGH_DEFAULT,
    'grok-4.6': GROK_HIGH_DEFAULT,
    'grok-4.5': {
      reasoning_options: [{ type: 'effort', values: ['high', 'low', 'medium'], default: 'high' }],
      thinking_level_map: {
        off: null,
        minimal: null,
        low: 'low',
        medium: 'medium',
        high: 'high',
        xhigh: 'high',
        max: null,
      },
    },
    'grok-4.3': {
      // The model card lists high and the reasoning reference omits it. Keep the existing Pi binding.
      reasoning_options: [{ type: 'effort', values: ['low', 'none', 'medium', 'high'], default: 'low' }],
    },
    'grok-4.20-multi-agent': {
      canonical_model_id: 'xai/grok-4.20-multi-agent-0309',
      aliases: ['grok-4.20-multi-agent-0309'],
      name: 'Grok 4.20 Multi-Agent',
      pi_api: 'openai-responses',
      base_url: 'https://api.x.ai/v1',
      limit: { context: 1_000_000 },
      modalities: { input: ['text', 'image'], output: ['text'] },
      reasoning: true,
      tool_call: true,
      // Low/medium select four agents. High/xhigh select sixteen.
      reasoning_options: [{ type: 'effort', values: ['low', 'high'] }],
      thinking_level_map: {
        off: null,
        minimal: null,
        low: 'low',
        medium: 'low',
        high: 'high',
        xhigh: 'high',
        max: null,
      },
      pricing: withFlatPricing(FLAT_USD, {
        input: 1.25,
        output: 2.5,
        cacheRead: 0.2,
        cacheWrite: null,
        // xAI starts long-context pricing at 200,000 tokens. Pidex uses a strict greater-than test.
        tiers: [{ inputTokensAbove: 199_999, input: 2.5, output: 5, cacheRead: 0.4, cacheWrite: null }],
      }),
    },
  },
}
