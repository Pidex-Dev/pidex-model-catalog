import { withFlatPricing } from '../schedules/helpers'
import { FLAT_USD } from '../schedules/templates'
import type { ProviderOverlay } from '../schema/catalog'
import type { ModelsDocumentV2, PricingPromotion, V2Api } from '../schema/catalog-v2'
import { minimaxM3OptionSpecs } from './providers/minimax'
import { GPT_63_ASTRA_DEFAULT_OPTION } from './providers/openai'
import {
  DEEPSEEK_FLASH_FAST_LEVELS,
  GLM_53_FAST_LEVELS,
  HY4_LEVELS,
  KIMI_K31_FAST_LEVELS,
  MUSE_EMBER_11_LEVELS,
  OPENCODE_GO_GLM_54_LEVELS,
  OPENCODE_GO_M4_LEVELS,
  OPENCODE_GO_STEP_5_LEVELS,
  opencodeGoOverlay,
  opencodeOverlay,
} from './providers/opencode'
import { QWEN4_MAX_REASONING_LEVELS } from './providers/qianwen'
import {
  qwenTokenPlanOverlay,
  QWENCLOUD_KIMI_K31_REASONING_LEVELS,
  qwencloudBeijingOverlay,
  qwencloudFrankfurtOverlay,
  qwencloudHongkongOverlay,
  qwencloudSingaporeOverlay,
  qwencloudTokyoOverlay,
  qwencloudVirginiaOverlay,
} from './providers/qwencloud'
import { zaiApiOverlay } from './providers/zai'

const OPENAI_FIRST_PROTOCOLS = ['openai-completions', 'openai-responses', 'anthropic-messages'] as const
const MINIMAX_PROTOCOLS = ['anthropic-messages', 'openai-completions'] as const
const MINIMAX_M4_PROTOCOLS = [...MINIMAX_PROTOCOLS, 'openai-responses'] as const
const OPENCODE_ALL_TEXT_PROTOCOLS = [
  'openai-completions',
  'openai-responses',
  'anthropic-messages',
  'google-generative-ai',
] as const

const openAiFirstProtocolsFor = (
  overlay: ProviderOverlay,
): Readonly<Record<string, readonly V2Api[]>> =>
  Object.fromEntries(Object.keys(overlay.models ?? {}).map((id) => [id, OPENAI_FIRST_PROTOCOLS]))

const opencodeProtocolsFor = (
  overlay: ProviderOverlay,
): Readonly<Record<string, readonly V2Api[]>> =>
  Object.fromEntries(
    Object.entries(overlay.models ?? {}).map(([id, model]) => {
      const native = (model.pi_api ?? 'openai-completions') as V2Api
      return [
        id,
        [native, ...OPENCODE_ALL_TEXT_PROTOCOLS.filter((protocol) => protocol !== native)],
      ]
    }),
  )

const MINIMAX_V2_RULE = {
  supportedProtocols: {
    'MiniMax-M4': MINIMAX_M4_PROTOCOLS,
    'MiniMax-M4-Highspeed': MINIMAX_M4_PROTOCOLS,
    'MiniMax-M3.1-Flash': MINIMAX_PROTOCOLS,
    'MiniMax-M3': MINIMAX_PROTOCOLS,
  },
} as const

const MOONSHOT_V2_RULE = {
  fastModels: {
    'kimi-k3.1-pro': 'kimi-k3.1-pro-highspeed',
    'kimi-k2.7-code': 'kimi-k2.7-code-highspeed',
  },
  supportedProtocols: {
    'kimi-k3.1-pro': OPENAI_FIRST_PROTOCOLS,
    'kimi-k3': OPENAI_FIRST_PROTOCOLS,
    'kimi-k2.7-code': ['openai-completions'],
    'kimi-k2.6': ['openai-completions'],
  },
} as const

export const canonicalModelNames: Readonly<Record<string, string>> = {
  'glm-5.3-flashx': 'zhipuai/glm-5.3-flashx',
}

const CHAT_REASONING_OPTION = {
  reasoningLevel: { map: '{"reasoning_effort": reasoningLevel}' },
}
const FIVE_LEVEL_EFFORT = `reasoningLevel == "low" || reasoningLevel == "medium" || reasoningLevel == "high"
  || reasoningLevel == "xhigh" || reasoningLevel == "max"`
const FIVE_LEVEL_CHAT_EFFORT = `${FIVE_LEVEL_EFFORT} ? {"reasoning_effort": reasoningLevel} : {}`
const THREE_LEVEL_CHAT_EFFORT = `reasoningLevel == "low" || reasoningLevel == "high" || reasoningLevel == "max"
  ? {"reasoning_effort": reasoningLevel} : {}`
const HY4_CHAT_EFFORT = `reasoningLevel == "none" || reasoningLevel == "off" || reasoningLevel == "disabled"
  ? {"reasoning_effort": "none"}
  : reasoningLevel == "high" || reasoningLevel == "enabled" ? {"reasoning_effort": "high"} : {}`
const RESPONSES_AND_CHAT = ['openai-responses', 'openai-completions'] as const

const QIANWEN_PAYGO_OPENAI_ENDPOINT = 'https://maas\\.qianwenaiapi\\.com/compatible-mode/v1/?'
const OPENCODE_OPENAI_ENDPOINT = 'https://opencode\\.ai/inference/openai/v1/?'
const OPENCODE_GO_OPENAI_ENDPOINT = 'https://opencode\\.ai/inference/go/openai/v1/?'
const OPENCODE_OPENAI_ENDPOINTS = `(?:${OPENCODE_OPENAI_ENDPOINT}|${OPENCODE_GO_OPENAI_ENDPOINT})`
const QWENCLOUD_PAYGO_HOST =
  'https://(?:(?:ap-southeast-1|cn-beijing|eu-central-1|cn-hongkong|ap-northeast-1|us-east-1)\\.)?maas\\.qwencloudapi\\.com'
const QWEN_PAYGO_OPENAI_ENDPOINT =
  `(?:${QIANWEN_PAYGO_OPENAI_ENDPOINT}|${QWENCLOUD_PAYGO_HOST}/compatible-mode/v1/?)`
const QWENCLOUD_KIMI_K31_MODEL = 'kimi-k3\\.1-pro'

const QWENCLOUD_MAX_SNAPSHOT_MODEL = 'qwen3\\.8-max-0902'
const QWEN38_OMNI_MODEL = 'qwen3\\.8-omni-flash'
const QWEN38_OMNI_LEVELS = ['xhigh', 'low', 'medium', 'none']
const QWEN38_EFFORT = `reasoningLevel == "disabled" || reasoningLevel == "off" ? "none"
  : reasoningLevel == "minimal" ? "low"
  : reasoningLevel == "enabled" || reasoningLevel == "high" || reasoningLevel == "max" ? "xhigh"
  : reasoningLevel`

const DEEPSEEK_CHAT_MODEL = 'deepseek-(?:flash|v4-pro)'
const DEEPSEEK_OPENAI_ENDPOINT = 'https://api\\.deepseek\\.com/?'
const DEEPSEEK_OFF = 'reasoningLevel == "disabled" || reasoningLevel == "none" || reasoningLevel == "off"'
const DEEPSEEK_EFFORT = `reasoningLevel == "minimal" ? "low"
  : reasoningLevel == "enabled" || reasoningLevel == "medium" || reasoningLevel == "xhigh" ? "high"
  : reasoningLevel == "ultra" ? "max"
  : reasoningLevel`
const QIANWEN_DEEPSEEK_1214_MODEL = 'deepseek-v4\\.1-flash-1214'
const QIANWEN_CN_HOST = 'https://(?:token-plan\\.)?maas\\.qianwenaiapi\\.com'
const QIANWEN_DEEPSEEK_1214_LEVELS = ['high', 'low', 'max', 'disabled']

const QWEN4_MAX_HOST = `(?:${QWENCLOUD_PAYGO_HOST}|https://(?:token-plan\\.)?maas\\.qianwenaiapi\\.com|https://token-plan\\.maas\\.qwencloudapi\\.com)`
const QWEN4_MAX_OPENAI_ENDPOINT = `${QWEN4_MAX_HOST}/compatible-mode/v1/?`
const QWEN4_MAX_OFF = 'reasoningLevel == "none" || reasoningLevel == "disabled" || reasoningLevel == "off"'
const QWEN4_MAX_EFFORT = `reasoningLevel == "enabled" || reasoningLevel == "medium" ? "high"
  : reasoningLevel == "max" ? "xhigh"
  : reasoningLevel`
const QWEN4_MAX_OPENAI_EFFORT = `${QWEN4_MAX_OFF} ? "none"
  : reasoningLevel == "minimal" ? "low"
  : (${QWEN4_MAX_EFFORT})`
const QWEN4_CHAT_REASONING_OPTION = {
  reasoningLevel: {
    values: QWEN4_MAX_REASONING_LEVELS,
    map: `{"reasoning_effort": (${QWEN4_MAX_OPENAI_EFFORT})}`,
  },
}

export const catalogOptionRules = [
  {
    modelMatch: 'qwen4-max',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: QWEN4_MAX_OPENAI_ENDPOINT,
    optionSpecs: QWEN4_CHAT_REASONING_OPTION,
  },
  {
    modelMatch: 'qwen4-35b-a3b',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: QWEN_PAYGO_OPENAI_ENDPOINT,
    optionSpecs: QWEN4_CHAT_REASONING_OPTION,
  },
  {
    modelMatch: 'qwen4-max',
    apiTypeMatch: 'openai-responses',
    baseUrlMatch: QWEN4_MAX_OPENAI_ENDPOINT,
    optionSpecs: {
      reasoningLevel: {
        values: QWEN4_MAX_REASONING_LEVELS,
        map: `{"reasoning": {"effort": (${QWEN4_MAX_OPENAI_EFFORT})}}`,
      },
    },
  },
  {
    modelMatch: 'qwen4-max',
    apiTypeMatch: 'anthropic-messages',
    baseUrlMatch: `${QWEN4_MAX_HOST}/apps/anthropic/?`,
    optionSpecs: {
      reasoningLevel: {
        values: QWEN4_MAX_REASONING_LEVELS,
        map: `${QWEN4_MAX_OFF}
          ? {"thinking": {"type": "disabled"}}
          : {"output_config": {"effort": (${QWEN4_MAX_EFFORT})}}`,
      },
    },
  },
  {
    modelMatch: QIANWEN_DEEPSEEK_1214_MODEL,
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: `${QIANWEN_CN_HOST}/compatible-mode/v1/?`,
    optionSpecs: {
      reasoningLevel: {
        values: QIANWEN_DEEPSEEK_1214_LEVELS,
        map: `${DEEPSEEK_OFF}
          ? {"enable_thinking": false}
          : {"reasoning_effort": (${DEEPSEEK_EFFORT})}`,
      },
    },
  },
  {
    modelMatch: QIANWEN_DEEPSEEK_1214_MODEL,
    apiTypeMatch: 'openai-responses',
    baseUrlMatch: `${QIANWEN_CN_HOST}/compatible-mode/v1/?`,
    optionSpecs: {
      reasoningLevel: {
        values: QIANWEN_DEEPSEEK_1214_LEVELS,
        map: `reasoningLevel == "ultra" ? {}
          : {"reasoning": {"effort": ${DEEPSEEK_OFF} ? "none" : (${DEEPSEEK_EFFORT})}}`,
      },
    },
  },
  {
    modelMatch: QIANWEN_DEEPSEEK_1214_MODEL,
    apiTypeMatch: 'anthropic-messages',
    baseUrlMatch: `${QIANWEN_CN_HOST}/apps/anthropic/?`,
    optionSpecs: {
      reasoningLevel: {
        values: ['enabled', 'disabled'],
        map: `{"thinking": {"type": ${DEEPSEEK_OFF} ? "disabled" : "enabled"}}`,
      },
    },
  },
  {
    modelMatch: DEEPSEEK_CHAT_MODEL,
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: DEEPSEEK_OPENAI_ENDPOINT,
    optionSpecs: {
      reasoningLevel: {
        map: `${DEEPSEEK_OFF}
          ? {"thinking": {"type": "disabled"}}
          : {"thinking": {"type": "enabled"}, "reasoning_effort": (${DEEPSEEK_EFFORT})}`,
      },
    },
  },
  {
    modelMatch: DEEPSEEK_CHAT_MODEL,
    apiTypeMatch: 'openai-responses',
    baseUrlMatch: DEEPSEEK_OPENAI_ENDPOINT,
    optionSpecs: {
      reasoningLevel: { map: `{"reasoning": {"effort": ${DEEPSEEK_OFF} ? "none" : (${DEEPSEEK_EFFORT})}}` },
    },
  },
  {
    modelMatch: DEEPSEEK_CHAT_MODEL,
    apiTypeMatch: 'anthropic-messages',
    baseUrlMatch: 'https://api\\.deepseek\\.com/anthropic/?',
    optionSpecs: {
      reasoningLevel: {
        map: `${DEEPSEEK_OFF}
          ? {"thinking": {"type": "disabled"}}
          : {"thinking": {"type": "enabled"}, "output_config": {"effort": (${DEEPSEEK_EFFORT})}}`,
      },
    },
  },
  {
    modelMatch: QWENCLOUD_MAX_SNAPSHOT_MODEL,
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: `${QWENCLOUD_PAYGO_HOST}/compatible-mode/v1/?`,
    optionSpecs: {
      reasoningLevel: { map: `{"reasoning_effort": (${QWEN38_EFFORT})}` },
    },
  },
  {
    modelMatch: QWENCLOUD_MAX_SNAPSHOT_MODEL,
    apiTypeMatch: 'openai-responses',
    baseUrlMatch: `${QWENCLOUD_PAYGO_HOST}/compatible-mode/v1/?`,
    optionSpecs: {
      reasoningLevel: { map: `{"reasoning": {"effort": (${QWEN38_EFFORT})}}` },
    },
  },
  {
    modelMatch: QWEN38_OMNI_MODEL,
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: QWEN_PAYGO_OPENAI_ENDPOINT,
    optionSpecs: {
      reasoningLevel: {
        values: QWEN38_OMNI_LEVELS,
        map: `{"reasoning_effort": (${QWEN38_EFFORT})}`,
      },
    },
  },
  {
    modelMatch: QWEN38_OMNI_MODEL,
    apiTypeMatch: 'openai-responses',
    baseUrlMatch: QWEN_PAYGO_OPENAI_ENDPOINT,
    optionSpecs: {
      reasoningLevel: {
        values: QWEN38_OMNI_LEVELS,
        map: `{"reasoning": {"effort": (${QWEN38_EFFORT})}}`,
      },
    },
  },
  {
    modelMatch: QWEN38_OMNI_MODEL,
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: 'https://opencode\\.ai/inference/openai/v1/?',
    optionSpecs: {
      reasoningLevel: {
        values: QWEN38_OMNI_LEVELS,
        map: `reasoningLevel == "none" || reasoningLevel == "off" || reasoningLevel == "disabled"
          ? {"reasoning_effort": "none"}
          : reasoningLevel == "low" || reasoningLevel == "medium" || reasoningLevel == "xhigh"
            ? {"reasoning_effort": reasoningLevel} : {}`,
      },
    },
  },
  {
    modelMatch: 'amazon-ergo-1\\.0',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: 'https://opencode\\.ai/inference/openai/v1/?',
    optionSpecs: {
      reasoningLevel: {
        values: ['medium', 'low', 'high', 'xhigh', 'max'],
        map: FIVE_LEVEL_CHAT_EFFORT,
      },
    },
  },
  {
    modelMatch: 'step-5',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: OPENCODE_GO_OPENAI_ENDPOINT,
    optionSpecs: {
      reasoningLevel: {
        values: OPENCODE_GO_STEP_5_LEVELS,
        map: FIVE_LEVEL_CHAT_EFFORT,
      },
    },
  },
  {
    modelMatch: 'glm-5\\.4',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: OPENCODE_GO_OPENAI_ENDPOINT,
    optionSpecs: {
      reasoningLevel: {
        values: OPENCODE_GO_GLM_54_LEVELS,
        map: THREE_LEVEL_CHAT_EFFORT,
      },
    },
  },
  {
    modelMatch: 'minimax-m4',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: OPENCODE_GO_OPENAI_ENDPOINT,
    optionSpecs: {
      reasoningLevel: {
        values: OPENCODE_GO_M4_LEVELS,
        map: FIVE_LEVEL_CHAT_EFFORT,
      },
    },
  },
  {
    modelMatch: 'minimax-m4',
    apiTypeMatch: 'anthropic-messages',
    baseUrlMatch: 'https://opencode\\.ai/inference/go/anthropic/?',
    optionSpecs: {
      reasoningLevel: {
        values: OPENCODE_GO_M4_LEVELS,
        map: `${FIVE_LEVEL_EFFORT} ? {"output_config": {"effort": reasoningLevel}} : {}`,
      },
    },
  },
  {
    modelMatch: 'muse-ember-1\\.1',
    apiTypeMatch: 'openai-responses',
    baseUrlMatch: OPENCODE_OPENAI_ENDPOINTS,
    optionSpecs: {
      reasoningLevel: {
        values: MUSE_EMBER_11_LEVELS,
        map: `reasoningLevel == "minimal" || ${FIVE_LEVEL_EFFORT}
          ? {"reasoning": {"effort": reasoningLevel}} : {}`,
      },
    },
  },
  {
    modelMatch: 'glm-5\\.3-fast',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: OPENCODE_OPENAI_ENDPOINTS,
    optionSpecs: {
      reasoningLevel: { values: GLM_53_FAST_LEVELS, map: THREE_LEVEL_CHAT_EFFORT },
    },
  },
  {
    modelMatch: 'kimi-k3\\.1-pro-fast',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: OPENCODE_OPENAI_ENDPOINTS,
    optionSpecs: {
      reasoningLevel: { values: KIMI_K31_FAST_LEVELS, map: THREE_LEVEL_CHAT_EFFORT },
    },
  },
  {
    modelMatch: 'deepseek-v4\\.1-flash-(?:ultra-)?fast',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: 'https://opencode\\.ai/inference/openai/v1/?',
    optionSpecs: {
      reasoningLevel: { values: DEEPSEEK_FLASH_FAST_LEVELS, map: THREE_LEVEL_CHAT_EFFORT },
    },
  },
  {
    modelMatch: 'deepseek-v4\\.1-flash(?:-fast)?',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: OPENCODE_GO_OPENAI_ENDPOINT,
    optionSpecs: {
      reasoningLevel: { map: THREE_LEVEL_CHAT_EFFORT },
    },
  },
  {
    modelMatch: 'hy4-flash',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: OPENCODE_GO_OPENAI_ENDPOINT,
    optionSpecs: {
      reasoningLevel: {
        values: HY4_LEVELS,
        map: HY4_CHAT_EFFORT,
      },
    },
  },
  {
    modelMatch: 'hy4',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: OPENCODE_OPENAI_ENDPOINTS,
    optionSpecs: {
      reasoningLevel: { map: HY4_CHAT_EFFORT },
    },
  },
  {
    modelMatch: 'minimax-m3\\.1-flash',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: OPENCODE_OPENAI_ENDPOINTS,
    optionSpecs: {
      reasoningLevel: { map: FIVE_LEVEL_CHAT_EFFORT },
    },
  },
  {
    modelMatch: 'claude-(?:opus|sonnet)-5-6',
    apiTypeMatch: 'anthropic-messages',
    baseUrlMatch: 'https://opencode\\.ai/inference/anthropic/?',
    optionSpecs: {
      reasoningLevel: {
        map: `${FIVE_LEVEL_EFFORT}
          ? {"thinking": {"type": "adaptive"}, "output_config": {"effort": reasoningLevel}} : {}`,
      },
    },
  },
  {
    modelMatch: 'kimi-k3\\.2-flash',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: OPENCODE_GO_OPENAI_ENDPOINT,
    optionSpecs: {
      reasoningLevel: { map: THREE_LEVEL_CHAT_EFFORT },
    },
  },
  {
    modelMatch: 'subq-savant-1\\.[45]',
    apiTypeMatch: 'openai-responses',
    baseUrlMatch: OPENCODE_GO_OPENAI_ENDPOINT,
    optionSpecs: {
      reasoningLevel: {
        map: `reasoningLevel == "low" || reasoningLevel == "high" || reasoningLevel == "max"
          ? {"reasoning": {"effort": reasoningLevel}} : {}`,
      },
    },
  },
  {
    modelMatch: 'vanchin/deepseek-v4\\.1-flash-1214',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: 'https://(?:cn-beijing\\.)?maas\\.qianwenaiapi\\.com/compatible-mode/v1/?',
    optionSpecs: {
      reasoningLevel: {
        map: `reasoningLevel == "high" || reasoningLevel == "max"
          ? {"reasoning_effort": reasoningLevel} : {}`,
      },
    },
  },
  {
    modelMatch: 'qwen3\\.8-(?:max|flash)',
    apiTypeMatch: 'anthropic-messages',
    baseUrlMatch: `${QWENCLOUD_PAYGO_HOST}/apps/anthropic/?`,
    optionSpecs: {
      reasoningLevel: {
        map: `reasoningLevel == "none"
          ? {"thinking": {"type": "disabled"}}
          : {"output_config": {"effort": reasoningLevel}}`,
      },
    },
  },
  {
    modelMatch: QWENCLOUD_KIMI_K31_MODEL,
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: `${QWENCLOUD_PAYGO_HOST}/compatible-mode/v1/?`,
    optionSpecs: {
      reasoningLevel: {
        values: QWENCLOUD_KIMI_K31_REASONING_LEVELS,
        map: 'reasoningLevel == "none" || reasoningLevel == "disabled" ? {"enable_thinking": false} : {"reasoning_effort": reasoningLevel}',
      },
    },
  },
  {
    modelMatch: QWENCLOUD_KIMI_K31_MODEL,
    apiTypeMatch: 'openai-responses',
    baseUrlMatch: `${QWENCLOUD_PAYGO_HOST}/compatible-mode/v1/?`,
    optionSpecs: {
      reasoningLevel: {
        values: QWENCLOUD_KIMI_K31_REASONING_LEVELS,
        map: 'reasoningLevel == "none" || reasoningLevel == "disabled" ? {"enable_thinking": false} : {"reasoning": {"effort": reasoningLevel}}',
      },
    },
  },
  {
    modelMatch: QWENCLOUD_KIMI_K31_MODEL,
    apiTypeMatch: 'anthropic-messages',
    baseUrlMatch: `${QWENCLOUD_PAYGO_HOST}/apps/anthropic/?`,
    optionSpecs: {
      reasoningLevel: {
        values: QWENCLOUD_KIMI_K31_REASONING_LEVELS,
        map: 'reasoningLevel == "none" || reasoningLevel == "disabled" ? {"thinking": {"type": "disabled"}} : {"output_config": {"effort": reasoningLevel}}',
      },
    },
  },
  {
    modelMatch: 'gpt-6\\.3-astra',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: 'https://api\\.openai\\.com/v1/?',
    optionSpecs: {
      reasoningLevel: { values: GPT_63_ASTRA_DEFAULT_OPTION, map: FIVE_LEVEL_CHAT_EFFORT },
    },
  },
  {
    modelMatch: 'gpt-6\\.3-astra',
    apiTypeMatch: 'openai-responses',
    baseUrlMatch: 'https://(?:api\\.openai\\.com|opencode\\.ai/inference/openai)/v1/?',
    optionSpecs: {
      reasoningLevel: {
        values: GPT_63_ASTRA_DEFAULT_OPTION,
        map: `${FIVE_LEVEL_EFFORT} ? {"reasoning": {"effort": reasoningLevel}} : {}`,
      },
    },
  },
  {
    modelMatch: 'gpt-6\\.(?:2-(?:astra|sol)|1-terra)|gpt-6-luna',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: 'https://api\\.openai\\.com/v1/?',
    optionSpecs: CHAT_REASONING_OPTION,
  },
  {
    modelMatch: 'grok-4\\.[3567]',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: 'https://api\\.x\\.ai/v1/?',
    optionSpecs: CHAT_REASONING_OPTION,
  },
  {
    modelMatch: 'gemini-4-(?:argon|carbon|hydrogen|neon)|gemini-3\\.8-flash',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: 'https://generativelanguage\\.googleapis\\.com/v1beta/openai/?',
    optionSpecs: CHAT_REASONING_OPTION,
  },
  {
    modelMatch: 'kimi/kimi-k3\\.1-pro(?:-highspeed)?',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: QIANWEN_PAYGO_OPENAI_ENDPOINT,
    optionSpecs: {
      reasoningLevel: {
        values: ['max'],
        map: 'reasoningLevel == "max" ? {"reasoning_effort": "max"} : {}',
      },
    },
  },
  {
    modelMatch: 'ZHIPU/GLM-5\\.[34]',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: QIANWEN_PAYGO_OPENAI_ENDPOINT,
    optionSpecs: {
      reasoningLevel: {
        values: ['max', 'low', 'high'],
        map: THREE_LEVEL_CHAT_EFFORT,
      },
    },
  },
  {
    modelMatch: 'antdigital/ling-3\\.2-air',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: QIANWEN_PAYGO_OPENAI_ENDPOINT,
    optionSpecs: {
      reasoningLevel: {
        values: ['enabled', 'disabled'],
        map: `reasoningLevel == "enabled" ? {"enable_thinking": true}
          : reasoningLevel == "disabled" || reasoningLevel == "off" || reasoningLevel == "none"
            ? {"enable_thinking": false} : {}`,
      },
    },
  },
  {
    modelMatch: 'MiniMax/MiniMax-M4',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: QIANWEN_PAYGO_OPENAI_ENDPOINT,
    optionSpecs: {
      reasoningLevel: {
        values: ['max', 'low', 'medium', 'high', 'xhigh'],
        map: FIVE_LEVEL_CHAT_EFFORT,
      },
    },
  },
  {
    modelMatch: 'kimi-k3\\.1-pro-prime',
    apiTypeMatch: 'openai-responses',
    baseUrlMatch: QIANWEN_PAYGO_OPENAI_ENDPOINT,
    optionSpecs: {
      reasoningLevel: {
        values: ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'],
        map: '{"reasoning": {"effort": reasoningLevel}}',
      },
    },
  },
  {
    modelMatch: 'kimi-k3\\.1-pro-prime',
    apiTypeMatch: 'anthropic-messages',
    baseUrlMatch: 'https://maas\\.qianwenaiapi\\.com/apps/anthropic/?',
    optionSpecs: {
      reasoningLevel: {
        values: ['disabled', 'low', 'medium', 'high', 'xhigh', 'max'],
        map: `reasoningLevel == "disabled"
          ? {"thinking": {"type": "disabled"}}
          : {"output_config": {"effort": reasoningLevel}}`,
      },
    },
  },
  {
    modelMatch: 'glm-5\\.4',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: 'https://(?:api\\.z\\.ai|open\\.bigmodel\\.cn)/api/coding/paas/v4/?',
    optionSpecs: {
      reasoningLevel: {
        map: '{"thinking": {"type": "enabled"}, "reasoning_effort": reasoningLevel}',
      },
    },
  },
  {
    modelMatch: 'glm-5\\.4',
    apiTypeMatch: 'anthropic-messages',
    baseUrlMatch: 'https://(?:api\\.z\\.ai|open\\.bigmodel\\.cn)/api/anthropic/?',
    optionSpecs: {
      reasoningLevel: {
        map: '{"output_config": {"effort": reasoningLevel}}',
      },
    },
  },
  {
    modelMatch: 'glm-5\\.3-flashx-legal',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: 'https://api\\.z\\.ai/api/paas/v4/?',
    optionSpecs: {
      reasoningLevel: {
        map: '{"thinking": {"type": "enabled"}, "reasoning_effort": reasoningLevel}',
      },
    },
  },
  {
    modelMatch: 'MiniMax-M4(?:-Highspeed)?',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: 'https://api\\.minimax\\.(?:cn|io)/v1/?',
    optionSpecs: {
      reasoningLevel: {
        map: `${FIVE_LEVEL_EFFORT}
          ? {"thinking": {"type": "adaptive"}, "reasoning_effort": reasoningLevel} : {}`,
      },
    },
  },
  {
    modelMatch: 'MiniMax-M4(?:-Highspeed)?',
    apiTypeMatch: 'anthropic-messages',
    baseUrlMatch: 'https://api\\.minimax\\.(?:cn|io)/anthropic/?',
    optionSpecs: {
      reasoningLevel: {
        map: `${FIVE_LEVEL_EFFORT}
          ? {"thinking": {"type": "adaptive"}, "output_config": {"effort": reasoningLevel}} : {}`,
      },
    },
  },
  {
    modelMatch: 'MiniMax-M4(?:-Highspeed)?',
    apiTypeMatch: 'openai-responses',
    baseUrlMatch: 'https://api\\.minimax\\.(?:cn|io)/v1/?',
    optionSpecs: {
      reasoningLevel: {
        map: `${FIVE_LEVEL_EFFORT} ? {"reasoning": {"effort": reasoningLevel}} : {}`,
      },
    },
  },
  {
    modelMatch: 'MiniMax-M3',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: 'https://api\\.minimax\\.(?:cn|io)/v1/?',
    optionSpecs: minimaxM3OptionSpecs,
  },
  {
    modelMatch: 'MiniMax-M3',
    apiTypeMatch: 'anthropic-messages',
    baseUrlMatch: 'https://api\\.minimax\\.(?:cn|io)/anthropic/?',
    optionSpecs: minimaxM3OptionSpecs,
  },
  {
    modelMatch: 'MiniMax-M3\\.1-Flash',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: 'https://api\\.minimax\\.(?:cn|io)/v1/?',
    optionSpecs: {
      reasoningLevel: {
        map: '{"thinking": {"type": "adaptive"}, "reasoning_effort": reasoningLevel}',
      },
    },
  },
  {
    modelMatch: 'qwen3\\.8-(?:max|flash)',
    apiTypeMatch: 'anthropic-messages',
    baseUrlMatch: 'https://maas\\.qianwenaiapi\\.com/apps/anthropic/?',
    optionSpecs: {
      reasoningLevel: {
        map: `reasoningLevel == "none"
          ? {"thinking": {"type": "disabled"}}
          : {"output_config": {"effort": reasoningLevel}}`,
      },
    },
  },
  {
    modelMatch: 'mimo-v2\\.6-(?:pro(?:-ultraspeed)?|flash)',
    apiTypeMatch: 'openai-completions',
    baseUrlMatch: 'https://api\\.xiaomimimo\\.com/v1/?',
    optionSpecs: {
      reasoningLevel: {
        map: '{"thinking": {"type": reasoningLevel == "disabled" || reasoningLevel == "none" ? "disabled" : "enabled"}}',
      },
    },
  },
] satisfies NonNullable<ModelsDocumentV2['optionRules']>

export const providerRules: Readonly<
  Record<
    string,
    {
      billingMode?: 'subscription' | 'free'
      scheduleId?: string
      endpointAliases?: readonly string[]
      routers?: readonly string[]
      routerPrefixes?: readonly string[]
      canonicalIds?: Readonly<Record<string, string>>
      fastModels?: Readonly<Record<string, string>>
      ultrafastModels?: Readonly<Record<string, string>>
      supportedProtocols?: Readonly<Record<string, readonly V2Api[]>>
      promotions?: Readonly<Record<string, readonly PricingPromotion[]>>
    }
  >
> = {
  openai: {
    supportedProtocols: {
      'gpt-6.3-astra': RESPONSES_AND_CHAT,
      'gpt-6.2-astra': RESPONSES_AND_CHAT,
      'gpt-6.2-sol': RESPONSES_AND_CHAT,
      'gpt-6.1-terra': RESPONSES_AND_CHAT,
      'gpt-6-luna': RESPONSES_AND_CHAT,
    },
  },
  'openai-codex': { billingMode: 'subscription' },
  xai: {
    supportedProtocols: {
      'grok-4.3': RESPONSES_AND_CHAT,
      'grok-4.5': RESPONSES_AND_CHAT,
      'grok-4.6': RESPONSES_AND_CHAT,
      'grok-4.7': RESPONSES_AND_CHAT,
      'grok-4.20-multi-agent': ['openai-responses'],
    },
  },
  google: {
    supportedProtocols: {
      'gemini-4-argon': ['openai-completions'],
      'gemini-4-carbon': ['openai-completions'],
      'gemini-4-hydrogen': ['openai-completions'],
      'gemini-4-neon': ['openai-completions'],
      'gemini-3.8-flash': ['google-generative-ai', 'openai-completions'],
    },
  },
  deepseek: {
    supportedProtocols: {
      'deepseek-flash': OPENAI_FIRST_PROTOCOLS,
      'deepseek-v4-pro': OPENAI_FIRST_PROTOCOLS,
    },
  },
  minimax: MINIMAX_V2_RULE,
  'minimax-cn': MINIMAX_V2_RULE,
  moonshotai: MOONSHOT_V2_RULE,
  'moonshotai-cn': MOONSHOT_V2_RULE,
  opencode: {
    endpointAliases: ['https://opencode.ai/inference/v1', 'https://opencode.ai/inference'],
    supportedProtocols: {
      ...opencodeProtocolsFor(opencodeOverlay),
      'claude-opus-5-6': ['anthropic-messages'],
      'claude-sonnet-5-6': ['anthropic-messages'],
      'deepseek-v4.1-flash-fast': ['openai-completions'],
      'deepseek-v4.1-flash-ultra-fast': ['openai-completions'],
      'glm-5.3-fast': ['openai-completions'],
      'gpt-6.3-astra': ['openai-responses'],
      'hy4': ['openai-completions'],
      'kimi-k3.1-pro-fast': ['openai-completions'],
      'minimax-m3.1-flash': ['openai-completions'],
      'muse-ember-1.1': ['openai-responses'],
    },
  },
  'opencode-go': {
    billingMode: 'subscription',
    scheduleId: 'flat-usd',
    endpointAliases: ['https://opencode.ai/inference/go/v1', 'https://opencode.ai/inference/go'],
    supportedProtocols: {
      ...opencodeProtocolsFor(opencodeGoOverlay),
      'deepseek-v4.1-flash-fast': ['openai-completions'],
      'glm-5.3-fast': ['openai-completions'],
        'glm-5.4': ['openai-completions'],
      'hy4-flash': ['openai-completions'],
      'kimi-k3.1-pro-fast': ['openai-completions'],
      'kimi-k3.2-flash': ['openai-completions'],
      'minimax-m4': ['openai-completions', 'anthropic-messages'],
      'muse-ember-1.1': ['openai-responses'],
        'step-5': ['openai-completions'],
      'subq-savant-1.4': ['openai-responses'],
      'subq-savant-1.5': ['openai-responses'],
    },
  },
  'qianwen-cn': {
    endpointAliases: ['https://cn-beijing.maas.qianwenaiapi.com/compatible-mode/v1'],
    canonicalIds: {
      'ZHIPU/GLM-5.3-FlashX': 'zhipuai/glm-5.3-flashx',
      'qwen3.7-text-embedding-flash': 'alibaba/qwen3.7-text-embedding-flash',
      'qwen3.7-text-rerank': 'alibaba/qwen3.7-text-rerank',
      'qwen3-vl-embedding': 'alibaba/qwen3-vl-embedding',
    },
    fastModels: { 'kimi/kimi-k3.1-pro': 'kimi/kimi-k3.1-pro-highspeed' },
    supportedProtocols: {
      'qwen4-max': OPENAI_FIRST_PROTOCOLS,
      'qwen3.8-max': OPENAI_FIRST_PROTOCOLS,
      'qwen3.8-flash': OPENAI_FIRST_PROTOCOLS,
      'qwen3.8-2.4t-a95b': OPENAI_FIRST_PROTOCOLS,
      'qwen3.7-plus': OPENAI_FIRST_PROTOCOLS,
      'qwen3.7-max': OPENAI_FIRST_PROTOCOLS,
      'qwen3.7-flash': OPENAI_FIRST_PROTOCOLS,
      'qwen3.8-omni-flash': OPENAI_FIRST_PROTOCOLS,
      'ZHIPU/GLM-5.3': OPENAI_FIRST_PROTOCOLS,
      'ZHIPU/GLM-5.3-Flash': OPENAI_FIRST_PROTOCOLS,
      'ZHIPU/GLM-5.3-FlashX': OPENAI_FIRST_PROTOCOLS,
      'deepseek-v4.1-flash': OPENAI_FIRST_PROTOCOLS,
      'deepseek-v4.1-flash-1017': OPENAI_FIRST_PROTOCOLS,
      'deepseek-v4.1-flash-1214': OPENAI_FIRST_PROTOCOLS,
      'vanchin/deepseek-v4.1-flash-1214': ['openai-completions'],
      'deepseek-v4-pro-0813': OPENAI_FIRST_PROTOCOLS,
      'kimi/kimi-k3.1-pro': OPENAI_FIRST_PROTOCOLS,
      'kimi-k3.1-pro-prime': ['openai-responses', 'anthropic-messages'],
    },
    promotions: {
      'qwen3.7-plus': [
        {
          id: 'qianwen-qwen3.7-plus-launch',
          label: '限时 5 折',
          startAt: '2026-11-01T00:00:00+08:00',
          endAt: '2026-12-31T23:59:59+08:00',
          discountFactor: 0.5,
        },
      ],
    },
  },
  'qwen-token-plan-cn': {
    billingMode: 'subscription',
    scheduleId: 'flat-cny',
    endpointAliases: ['https://token-plan.cn-beijing.maas.aliyuncs.com/compatible-mode/v1'],
    routers: ['auto', 'decision-model-preview'],
    supportedProtocols: {
      auto: OPENAI_FIRST_PROTOCOLS,
      'decision-model-preview': ['openai-completions'],
      'qwen4-max': OPENAI_FIRST_PROTOCOLS,
      'qwen4-max-preview': OPENAI_FIRST_PROTOCOLS,
      'qwen3.8-max': OPENAI_FIRST_PROTOCOLS,
      'qwen3.8-flash': OPENAI_FIRST_PROTOCOLS,
      'qwen3.7-plus': OPENAI_FIRST_PROTOCOLS,
      'qwen3.7-max': OPENAI_FIRST_PROTOCOLS,
      'qwen3.6-flash': OPENAI_FIRST_PROTOCOLS,
      'deepseek-v4.1-flash': OPENAI_FIRST_PROTOCOLS,
      'deepseek-v4.1-flash-1017': OPENAI_FIRST_PROTOCOLS,
      'deepseek-v4.1-flash-1214': OPENAI_FIRST_PROTOCOLS,
      'deepseek-v4-pro': OPENAI_FIRST_PROTOCOLS,
      'deepseek-v4-pro-0813': OPENAI_FIRST_PROTOCOLS,
      'deepseek-v4-flash-0731': OPENAI_FIRST_PROTOCOLS,
      'ZHIPU/GLM-5.3': OPENAI_FIRST_PROTOCOLS,
      'ZHIPU/GLM-5.2': OPENAI_FIRST_PROTOCOLS,
      'glm-5.3': OPENAI_FIRST_PROTOCOLS,
      'glm-5.2': OPENAI_FIRST_PROTOCOLS,
    },
  },
  'qwen-token-plan': {
    billingMode: 'subscription',
    scheduleId: 'flat-usd',
    endpointAliases: ['https://token-plan.ap-southeast-1.maas.aliyuncs.com/compatible-mode/v1'],
    routers: ['auto'],
    supportedProtocols: openAiFirstProtocolsFor(qwenTokenPlanOverlay),
  },
  'qwen-token-plan-individual': { billingMode: 'subscription' },
  'qwencloud-singapore': {
    endpointAliases: [
      'https://maas.qwencloudapi.com/compatible-mode/v1',
      'https://maas.qwencloudapi.com/apps/anthropic',
    ],
    supportedProtocols: openAiFirstProtocolsFor(qwencloudSingaporeOverlay),
  },
  'qwencloud-beijing': {
    supportedProtocols: openAiFirstProtocolsFor(qwencloudBeijingOverlay),
  },
  'qwencloud-virginia': {
    supportedProtocols: openAiFirstProtocolsFor(qwencloudVirginiaOverlay),
  },
  'qwencloud-frankfurt': {
    supportedProtocols: openAiFirstProtocolsFor(qwencloudFrankfurtOverlay),
  },
  'qwencloud-hongkong': {
    supportedProtocols: openAiFirstProtocolsFor(qwencloudHongkongOverlay),
  },
  'qwencloud-tokyo': {
    supportedProtocols: openAiFirstProtocolsFor(qwencloudTokyoOverlay),
  },
  xiaomi: {
    ultrafastModels: {
      'mimo-v2.6-pro': 'mimo-v2.6-pro-ultraspeed',
    },
    supportedProtocols: {
      'mimo-v2.6-pro': OPENAI_FIRST_PROTOCOLS,
      'mimo-v2.6-flash': OPENAI_FIRST_PROTOCOLS,
    },
  },
  'xiaomi-cn': {
    ultrafastModels: {
      'mimo-v2.6-pro': 'mimo-v2.6-pro-ultraspeed',
    },
    supportedProtocols: {
      'mimo-v2.6-pro': OPENAI_FIRST_PROTOCOLS,
      'mimo-v2.6-flash': OPENAI_FIRST_PROTOCOLS,
    },
  },
  'xiaomi-token-plan-cn': {
    billingMode: 'subscription',
    scheduleId: 'flat-cny',
    ultrafastModels: {
      'mimo-v2.6-pro': 'mimo-v2.6-pro-ultraspeed',
    },
    supportedProtocols: {
      'mimo-v2.6-pro': OPENAI_FIRST_PROTOCOLS,
      'mimo-v2.6-flash': OPENAI_FIRST_PROTOCOLS,
    },
  },
  'xiaomi-token-plan-sgp': {
    billingMode: 'subscription',
    scheduleId: 'flat-usd',
    ultrafastModels: {
      'mimo-v2.6-pro': 'mimo-v2.6-pro-ultraspeed',
    },
    supportedProtocols: {
      'mimo-v2.6-pro': OPENAI_FIRST_PROTOCOLS,
      'mimo-v2.6-flash': OPENAI_FIRST_PROTOCOLS,
    },
  },
  'xiaomi-token-plan-ams': {
    billingMode: 'subscription',
    scheduleId: 'flat-usd',
    ultrafastModels: {
      'mimo-v2.6-pro': 'mimo-v2.6-pro-ultraspeed',
    },
    supportedProtocols: {
      'mimo-v2.6-pro': OPENAI_FIRST_PROTOCOLS,
      'mimo-v2.6-flash': OPENAI_FIRST_PROTOCOLS,
    },
  },
  'zai-api': {
    canonicalIds: { 'glm-5.3-flashx': 'zhipuai/glm-5.3-flashx' },
    supportedProtocols: openAiFirstProtocolsFor(zaiApiOverlay),
  },
  zai: {
    billingMode: 'subscription',
    scheduleId: 'flat-usd',
    fastModels: {
      'glm-5.3': 'glm-5.3-highspeed',
      'glm-5.2': 'glm-5.2-highspeed',
    },
    supportedProtocols: {
      'glm-5.4': OPENAI_FIRST_PROTOCOLS,
      'glm-5.3': OPENAI_FIRST_PROTOCOLS,
      'glm-5.3-flash': OPENAI_FIRST_PROTOCOLS,
      'glm-5.2': OPENAI_FIRST_PROTOCOLS,
      'glm-5-turbo': OPENAI_FIRST_PROTOCOLS,
      'glm-4.7': OPENAI_FIRST_PROTOCOLS,
    },
  },
  'zai-coding-cn': {
    billingMode: 'subscription',
    scheduleId: 'flat-cny',
    fastModels: {
      'glm-5.3': 'glm-5.3-highspeed',
    },
    supportedProtocols: {
      'glm-5.4': OPENAI_FIRST_PROTOCOLS,
      'glm-5.3': OPENAI_FIRST_PROTOCOLS,
      'glm-5.3-flash': OPENAI_FIRST_PROTOCOLS,
      'glm-4.6v': OPENAI_FIRST_PROTOCOLS,
    },
  },
  openrouter: {
    routerPrefixes: ['~'],
    routers: [
      'auto',
      'openrouter/auto',
      'openrouter/auto-beta',
      'openrouter/free',
      'openrouter/fusion',
      'openrouter/pareto-code',
    ],
  },
  fireworks: { routerPrefixes: ['accounts/fireworks/routers/'] },
  typesafe: { routers: ['typesafe/jev-router'] },
  zhipuai: { canonicalIds: { 'glm-5.3-flashx': 'zhipuai/glm-5.3-flashx' } },
}

export const historicalReference = {
  'minimax/minimax-m2.7': withFlatPricing(FLAT_USD, {
    input: 0.3,
    output: 1.2,
    cacheRead: 0.06,
    cacheWrite: 0.375,
  }),
  'minimax/minimax-m2.7-highspeed': withFlatPricing(FLAT_USD, {
    input: 0.6,
    output: 2.4,
    cacheRead: 0.06,
    cacheWrite: 0.375,
  }),
  'xiaomi/mimo-v2.5': withFlatPricing(FLAT_USD, {
    input: 0.14,
    output: 0.28,
    cacheRead: 0.0028,
    cacheWrite: 0,
  }),
  'xiaomi/mimo-v2.5-pro': withFlatPricing(FLAT_USD, {
    input: 0.435,
    output: 0.87,
    cacheRead: 0.0036,
    cacheWrite: 0,
  }),
  'xiaomi/mimo-v2.5-pro-ultraspeed': withFlatPricing(FLAT_USD, {
    input: 1.305,
    output: 2.61,
    cacheRead: 0.0108,
    cacheWrite: 0,
  }),
}
