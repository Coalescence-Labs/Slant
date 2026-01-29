import { generateText, streamText } from 'ai'
import { createOpenAI } from '@ai-sdk/openai'

// Initialize OpenAI client with Vercel AI Gateway support
// When deployed on Vercel, this automatically routes through Vercel AI Gateway
// For local development:
//   1. Set AI_GATEWAY_API_KEY (recommended) - routes through gateway
//      NOTE: The gateway must be configured with OpenAI API keys in Vercel dashboard
//      OR you can also set OPENAI_API_KEY for BYOK (Bring Your Own Key) support
//   2. Or set OPENAI_API_KEY for direct OpenAI API access (bypasses gateway)
const gatewayApiKey = process.env.AI_GATEWAY_API_KEY
const openaiApiKey = process.env.OPENAI_API_KEY

if (!gatewayApiKey && !openaiApiKey) {
  console.warn(
    'Warning: Neither AI_GATEWAY_API_KEY nor OPENAI_API_KEY is set. ' +
    'LLM features will not work. Please set one of these environment variables.'
  )
}

// Create gateway client if gateway API key is available
const gatewayClient = gatewayApiKey
  ? createOpenAI({
      apiKey: gatewayApiKey,
      baseURL: 'https://ai-gateway.vercel.sh/v1',
    })
  : null

// Create direct OpenAI client as fallback
const directOpenAIClient = openaiApiKey
  ? createOpenAI({
      apiKey: openaiApiKey,
      baseURL: process.env.OPENAI_API_BASE_URL || undefined,
    })
  : null

// Helper function to get model instance
// Prefers gateway if available, falls back to direct OpenAI API
export function getModel(modelId: string = 'google/gemini-3-flash') {
  if (gatewayClient) {
    return gatewayClient(modelId)
  }
  if (directOpenAIClient) {
    return directOpenAIClient(modelId)
  }
  throw new Error(
    'No API key configured. Please set either AI_GATEWAY_API_KEY or OPENAI_API_KEY in your environment variables.'
  )
}

export interface GenerateOptions {
  systemPrompt?: string
  temperature?: number
  maxTokens?: number
}

/**
 * Generate text using LLM
 */
export async function generateLLMText(
  prompt: string,
  options: GenerateOptions & { modelId?: string } = {}
): Promise<string> {
  const { systemPrompt, temperature = 0.7, maxTokens = 10000, modelId = 'google/gemini-3-flash' } = options
  const model = getModel(modelId)

  const result = await generateText({
    model,
    prompt: systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt,
    temperature,
    maxTokens: Math.min(maxTokens, 10000), // Cap at 10000 tokens
  })

  return result.text
}

/**
 * Stream text generation (for real-time updates)
 */
export async function streamLLMText(
  prompt: string,
  options: GenerateOptions & { modelId?: string } = {}
): Promise<ReadableStream<string>> {
  const { systemPrompt, temperature = 0.7, maxTokens = 10000, modelId = 'google/gemini-3-flash' } = options
  const model = getModel(modelId)

  const result = await streamText({
    model,
    prompt: systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt,
    temperature,
    maxTokens: Math.min(maxTokens, 10000), // Cap at 10000 tokens
  })

  return result.textStream
}

/**
 * Generate a personality system prompt from a description
 */
export async function generatePersonalityPrompt(description: string): Promise<string> {
  const prompt = `Create a detailed system prompt for an AI personality based on this description: "${description}"

The system prompt should:
1. Define the personality's voice, tone, and style
2. Include specific writing preferences and quirks
3. Be detailed enough to produce consistent outputs
4. Be written in second person ("You are...")

Return only the system prompt, nothing else.`

  return generateLLMText(prompt, { temperature: 0.8, maxTokens: 10000 })
}

/**
 * Generate text from a user prompt (for the AI prompt generator)
 */
export async function generateTextFromPrompt(userPrompt: string): Promise<string> {
  const prompt = `Generate a sample text based on this description: "${userPrompt}"

The text should be:
- Well-written and engaging
- Appropriate for the described purpose
- 2-4 paragraphs in length
- Ready to be processed by different AI personalities

Return only the generated text, nothing else.`

  return generateLLMText(prompt, { temperature: 0.9, maxTokens: 10000 })
}

/**
 * Generate personality description insight
 */
export async function generatePersonalityDescription(
  personalityName: string,
  systemPrompt: string,
  sampleOutput: string
): Promise<string> {
  const prompt = `Analyze this AI personality and provide a detailed description of its traits, tone, and style.

Personality Name: ${personalityName}
System Prompt: ${systemPrompt}
Sample Output: ${sampleOutput}

Provide a 2-3 paragraph description that captures:
- The personality's core traits
- Writing style and tone
- Unique characteristics
- When this personality would be most effective

Return only the description, nothing else.`

  return generateLLMText(prompt, { temperature: 0.7, maxTokens: 10000 })
}

/**
 * Generate comparison between two personalities
 */
export async function generatePersonalityComparison(
  personality1Name: string,
  output1: string,
  personality2Name: string,
  output2: string,
  inputText: string
): Promise<string> {
  const prompt = `Compare how these two AI personalities processed the same input text.

Input Text: "${inputText}"

${personality1Name} Output:
${output1}

${personality2Name} Output:
${output2}

Provide a detailed comparison (2-3 paragraphs) highlighting:
- Key differences in tone, style, and approach
- What each personality emphasizes
- When you might prefer one over the other

Return only the comparison, nothing else.`

  return generateLLMText(prompt, { temperature: 0.7, maxTokens: 10000 })
}
