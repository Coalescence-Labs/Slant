import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Available LLM models via AI SDK Gateway
export const AVAILABLE_LLM_MODELS = [
  { 
    id: 'anthropic/claude-sonnet-4.5', 
    label: 'Claude Sonnet 4.5', 
    provider: 'anthropic',
    pricing: { input: 0.50, output: 3.00 }
  },
  { 
    id: 'anthropic/claude-haiku-4.5', 
    label: 'Claude Haiku 4.5', 
    provider: 'anthropic',
    pricing: { input: 0.27, output: 0.40 }
  },
  { 
    id: 'google/gemini-3-flash', 
    label: 'Gemini 3 Flash', 
    provider: 'google',
    pricing: { input: 0.10, output: 0.40 }
  },
  { 
    id: 'google/gemini-3-pro-preview', 
    label: 'Gemini 3 Pro Preview', 
    provider: 'google',
    pricing: { input: 0.30, output: 2.50 }
  },
  { 
    id: 'openai/gpt-5.2', 
    label: 'GPT-5.2', 
    provider: 'openai',
    pricing: { input: 3.00, output: 15.00 }
  },
  { 
    id: 'openai/gpt-5.2-codex', 
    label: 'GPT-5.2 Codex', 
    provider: 'openai',
    pricing: { input: 3.00, output: 15.00 }
  },
  { 
    id: 'openai/gpt-5.2-chat', 
    label: 'GPT-5.2 Chat', 
    provider: 'openai',
    pricing: { input: 3.00, output: 15.00 }
  },
  { 
    id: 'openai/gpt-5-mini', 
    label: 'GPT-5 Mini', 
    provider: 'openai',
    pricing: { input: 0.20, output: 0.50 }
  },
  { 
    id: 'deepseek/deepseek-v3.2', 
    label: 'DeepSeek V3.2', 
    provider: 'deepseek',
    pricing: { input: 3.00, output: 15.00 }
  },
  { 
    id: 'moonshotai/kimi-k2-turbo', 
    label: 'Kimi K2 Turbo', 
    provider: 'moonshotai',
    pricing: { input: 0.30, output: 2.50 }
  },
  { 
    id: 'perplexity/sonar-reasoning-pro', 
    label: 'Sonar Reasoning Pro', 
    provider: 'perplexity',
    pricing: { input: 2.00, output: 8.00 }
  },
  { 
    id: 'perplexity/sonar-reasoning', 
    label: 'Sonar Reasoning', 
    provider: 'perplexity',
    pricing: { input: 1.00, output: 5.00 }
  },
  { 
    id: 'minimax/minimax-m2.1-lightning', 
    label: 'Minimax M2.1 Lightning', 
    provider: 'minimax',
    pricing: { input: 0.20, output: 0.50 }
  },
  { 
    id: 'openai/gpt-oss-120b', 
    label: 'GPT OSS 120B', 
    provider: 'openai',
    pricing: { input: 0.20, output: 0.50 }
  },
  { 
    id: 'moonshotai/kimi-k2-thinking', 
    label: 'Kimi K2 Thinking', 
    provider: 'moonshotai',
    pricing: { input: 0.30, output: 2.50 }
  },
  { 
    id: 'moonshotai/kimi-k2', 
    label: 'Kimi K2', 
    provider: 'moonshotai',
    pricing: { input: 0.30, output: 2.50 }
  },
] as const

export type LLMModel = (typeof AVAILABLE_LLM_MODELS)[number]['id']

// Predescribed text prompts
export const PREDESCRIBED_PROMPTS = [
  {
    id: 'letter',
    label: 'A letter to a friend',
    text: `Dear [Friend's Name],

I hope this letter finds you well. I've been thinking about our conversation last week, and I wanted to share some thoughts that have been on my mind.

Life has been moving at such a fast pace lately, hasn't it? Sometimes I find myself caught up in the daily routine, forgetting to pause and appreciate the small moments that make everything worthwhile.

I'd love to hear what you've been up to. Let's plan to catch up soon—maybe over coffee or a walk in the park?

Take care,
[Your Name]`,
  },
  {
    id: 'product',
    label: 'Product description',
    text: `Introducing our latest innovation: a thoughtfully designed product that seamlessly blends form and function.

Crafted with premium materials and attention to detail, this product represents years of research and development. Every aspect has been carefully considered to provide an exceptional user experience.

Whether you're looking for reliability, style, or cutting-edge features, this product delivers on all fronts. It's more than just an item—it's a solution designed to enhance your daily life.

Experience the difference that quality and thoughtful design can make.`,
  },
  {
    id: 'story',
    label: 'Creative story opening',
    text: `The morning mist clung to the cobblestone streets like a ghost unwilling to let go of the night. Sarah pulled her coat tighter, her breath visible in the crisp autumn air as she walked toward the old bookstore on the corner.

There was something different about it today. The windows, usually dark and dusty, seemed to shimmer with an inner light. The door, which she'd never seen open, stood slightly ajar, inviting her in.

She hesitated at the threshold, feeling the weight of countless stories waiting inside. This was more than a bookstore—it was a gateway, and she was about to step through.`,
  },
  {
    id: 'email',
    label: 'Professional email',
    text: `Subject: Follow-up on Our Recent Discussion

Dear [Recipient Name],

I hope this email finds you well. I wanted to follow up on our recent conversation regarding [topic].

After careful consideration, I believe we have an opportunity to [proposed action or solution]. This approach would allow us to [benefit or outcome] while addressing the key concerns we discussed.

I've attached a brief proposal outlining the details. I'm happy to schedule a call to discuss this further at your convenience.

Thank you for your time and consideration. I look forward to hearing your thoughts.

Best regards,
[Your Name]`,
  },
  {
    id: 'poem',
    label: 'Poetic reflection',
    text: `In the quiet hours before dawn,
when the world holds its breath,
I find myself thinking of you.

The way light filters through morning mist,
reminds me of your laughter—
soft, warm, and full of possibility.

Time moves differently here,
in this space between night and day,
where thoughts become memories
and memories become dreams.`,
  },
] as const
