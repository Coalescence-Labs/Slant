'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useError } from '@/components/ErrorProvider'
import { useAppStore } from '@/store/useAppStore'
import { PREDESCRIBED_PROMPTS, AVAILABLE_LLM_MODELS } from '@/lib/utils'
import { PersonalitySelector } from '@/components/PersonalitySelector'
import { cn } from '@/lib/utils'
import { motion, AnimatePresence } from 'framer-motion'

export function InputPanel() {
  const { showError } = useError()
  const {
    inputText,
    setInputText,
    isLoading,
    setLoading,
    currentPersonality,
    selectedModel,
    setSelectedModel,
    setCurrentResponse,
  } = useAppStore()
  const [isPromptGeneratorExpanded, setIsPromptGeneratorExpanded] = useState(false)
  const [promptInput, setPromptInput] = useState('')
  const [isGeneratingText, setIsGeneratingText] = useState(false)
  const [isTextGenerationCollapsed, setIsTextGenerationCollapsed] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const promptTextareaRef = useRef<HTMLTextAreaElement>(null)
  const [promptHeightPx, setPromptHeightPx] = useState<number>(48)
  const [maxPromptHeightPx, setMaxPromptHeightPx] = useState<number>(320)

  const collapsedPromptHeightPx = 48

  // Token calculation: roughly 1 token ≈ 4 characters
  // Cost calculation: $5 per million input tokens = $0.000005 per token
  // Target: ~$0.05 per prompt = 10,000 tokens
  const MAX_TOKENS = 10000
  const MAX_CHARACTERS = MAX_TOKENS * 4 // 40000 characters
  const WARNING_THRESHOLD = 0.75 // Show progress at 75% (7500 tokens)
  const WARNING_TOKENS = Math.floor(MAX_TOKENS * WARNING_THRESHOLD) // 7500 tokens
  const WARNING_CHARACTERS = WARNING_TOKENS * 4 // 30000 characters

  const calculateTokens = (text: string): number => {
    return Math.ceil(text.length / 4)
  }

  const currentTokens = calculateTokens(inputText)
  const tokenPercentage = (currentTokens / MAX_TOKENS) * 100
  const showProgress = currentTokens >= WARNING_TOKENS

  useEffect(() => {
    const updateMax = () => {
      // Grow up to 40vh, then become scrollable.
      const nextMax = Math.max(180, Math.round(window.innerHeight * 0.4))
      setMaxPromptHeightPx(nextMax)
    }

    updateMax()
    window.addEventListener('resize', updateMax)
    return () => window.removeEventListener('resize', updateMax)
  }, [])

  const syncPromptHeight = useMemo(() => {
    return (forceCollapsed?: boolean) => {
      const el = promptTextareaRef.current
      if (!el) return

      if (forceCollapsed) {
        setPromptHeightPx(collapsedPromptHeightPx)
        return
      }

      // Measure natural height, clamp, then animate via CSS transition.
      const prev = el.style.height
      el.style.height = 'auto'
      const natural = el.scrollHeight
      el.style.height = prev

      const clamped = Math.min(natural, maxPromptHeightPx)
      setPromptHeightPx(Math.max(clamped, collapsedPromptHeightPx))
    }
  }, [maxPromptHeightPx])

  const handlePresetClick = async (preset: { id: string; label: string; text: string }) => {
    // Generate a prompt (not a full response) based on the preset
    setIsGeneratingText(true)
    setLoading(true)

    try {
      // Generate a prompt/instruction that will be used as input for the personality response
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'generate-text',
          prompt: `Based on this example ${preset.label.toLowerCase()}:\n\n${preset.text}\n\nGenerate a prompt or instruction (not the full text) that would be used to create a similar ${preset.label.toLowerCase()}. The prompt should be a clear instruction or request that someone would give to an AI to generate this type of content. Return only the prompt, nothing else.`,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        const errorMessage = errorData.error || 'Failed to generate prompt'

        // Handle rate limit errors
        if (response.status === 429 && errorData.rateLimit) {
          const { remainingRequests, remainingTokens, resetAt } = errorData.rateLimit
          const resetTime = resetAt ? new Date(resetAt).toLocaleTimeString() : 'soon'
          throw new Error(
            `${errorMessage}\n\nRemaining requests: ${remainingRequests || 0}\nRemaining tokens: ${remainingTokens || 0}\nReset at: ${resetTime}`
          )
        }

        throw new Error(errorMessage)
      }

      const { text } = await response.json()
      setInputText(text)
      setIsTextGenerationCollapsed(true) // Close the section after successful generation
      textareaRef.current?.focus()
      toast.success('Prompt generated successfully')
    } catch (error) {
      console.error('Error generating prompt:', error)
      showError(error, `Failed to generate prompt for ${preset.label.toLowerCase()}`)
      // Fallback: use a simple prompt based on the preset label
      setInputText(`Write a ${preset.label.toLowerCase()}`)
      textareaRef.current?.focus()
    } finally {
      setIsGeneratingText(false)
      setLoading(false)
    }
  }

  const handlePromptGeneratorFocus = () => {
    setIsPromptGeneratorExpanded(true)
    requestAnimationFrame(() => syncPromptHeight())
  }

  const handlePromptGeneratorBlur = () => {
    if (!promptInput.trim()) {
      setIsPromptGeneratorExpanded(false)
      syncPromptHeight(true)
    }
  }

  const handleGenerateText = async () => {
    if (!promptInput.trim()) return

    setIsGeneratingText(true)
    setLoading(true)

    try {
      // Wrap user input in a scaffolding prompt that instructs the LLM to generate a prompt
      const scaffoldingPrompt = `Based on this description: "${promptInput}"

Generate a prompt or instruction (not the full content) that would be used to create this type of content. The prompt should be a clear instruction or request that someone would give to an AI to generate this type of content. 

For example:
- If the description is "A recipe", the prompt might be "Write a detailed recipe for a classic chocolate chip cookie"
- If the description is "A letter", the prompt might be "Write a friendly letter to a friend about your recent vacation"

Return only the generated prompt, nothing else.`

      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'generate-text',
          prompt: scaffoldingPrompt,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        const errorMessage = errorData.error || 'Failed to generate text'

        // Handle rate limit errors
        if (response.status === 429 && errorData.rateLimit) {
          const { remainingRequests, remainingTokens, resetAt } = errorData.rateLimit
          const resetTime = resetAt ? new Date(resetAt).toLocaleTimeString() : 'soon'
          throw new Error(
            `${errorMessage}\n\nRemaining requests: ${remainingRequests || 0}\nRemaining tokens: ${remainingTokens || 0}\nReset at: ${resetTime}`
          )
        }

        throw new Error(errorMessage)
      }

      const { text } = await response.json()
      setInputText(text)
      setPromptInput('')
      setIsPromptGeneratorExpanded(false)
      setIsTextGenerationCollapsed(true) // Close the section after successful generation
      textareaRef.current?.focus()
      toast.success('Prompt generated successfully')
    } catch (error) {
      console.error('Error generating text:', error)
      showError(error, 'Failed to generate text from prompt')
    } finally {
      setIsGeneratingText(false)
      setLoading(false)
    }
  }

  const handleGenerateResponse = async () => {
    if (!inputText.trim() || !currentPersonality) {
      toast.error('Please enter text and select a personality', {
        description: 'Both fields are required to generate a response',
      })
      return
    }

    setLoading(true)

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'generate-response',
          personalityId: currentPersonality.id,
          inputText,
          modelId: selectedModel,
          userId: 'default-user',
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        const errorMessage = errorData.error || 'Failed to generate response'

        // Handle rate limit errors with more detail
        if (response.status === 429 && errorData.rateLimit) {
          const { remainingRequests, remainingTokens, resetAt } = errorData.rateLimit
          const resetTime = resetAt ? new Date(resetAt).toLocaleTimeString() : 'soon'
          throw new Error(
            `${errorMessage}\n\nRemaining requests: ${remainingRequests || 0}\nRemaining tokens: ${remainingTokens || 0}\nReset at: ${resetTime}`
          )
        }

        throw new Error(errorMessage)
      }

      const { response: newResponse } = await response.json()
      setCurrentResponse(newResponse)
      toast.success('Response generated successfully')
    } catch (error) {
      console.error('Error generating response:', error)
      showError(error, 'Failed to generate response')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="h-full flex flex-col bg-cream-50 dark:bg-dark-surface p-8 md:p-12 overflow-y-auto overscroll-contain">
      {/* Section Title */}
      <h2 className="text-2xl font-semibold text-gray-900 dark:text-dark-textPrimary mb-6">
        Input & Configuration
      </h2>

      {/* Personality Selector */}
      <div className="mb-6">
        <PersonalitySelector />
      </div>

      {/* Text Generation Section */}
      <div className="mb-6">
        <div className="space-y-1">
          <button
            onClick={() => setIsTextGenerationCollapsed(!isTextGenerationCollapsed)}
            className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-dark-textPrimary hover:opacity-70 transition-opacity"
          >
            <span className={cn(
              isGeneratingText && 'shimmer'
            )}>
              Prompt Text Generation
            </span>
            <motion.svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              animate={{ rotate: isTextGenerationCollapsed ? -90 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </motion.svg>
          </button>

          <AnimatePresence>
            {!isTextGenerationCollapsed && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden rounded-lg section-gradient pt-6"
              >
                <div className="space-y-2 px-4">
                  {/* Predescribed Text Buttons */}
                  <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                    {PREDESCRIBED_PROMPTS.map((preset) => (
                      <button
                        key={preset.id}
                        onClick={() => handlePresetClick(preset)}
                        disabled={isGeneratingText || isLoading}
                        className={cn(
                          'px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap',
                          'bg-white dark:bg-dark-elevated border border-cream-200 dark:border-dark-border',
                          'hover:bg-cream-100 dark:hover:bg-dark-muted',
                          'text-gray-900 dark:text-dark-textPrimary',
                          'transition-colors duration-base',
                          'focus-ring focus:ring-2 focus:ring-accent-light dark:focus:ring-accent-dark transition-[box-shadow] duration-focus',
                          'disabled:opacity-50 disabled:cursor-not-allowed'
                        )}
                      >
                        {isGeneratingText ? 'Generating...' : preset.label}
                      </button>
                    ))}
                  </div>

                  {/* AI Prompt Generator */}
                  <div className="relative">
                    <textarea
                      ref={promptTextareaRef}
                      value={promptInput}
                      onChange={(e) => {
                        setPromptInput(e.target.value)
                        requestAnimationFrame(() => syncPromptHeight())
                      }}
                      onFocus={handlePromptGeneratorFocus}
                      onBlur={handlePromptGeneratorBlur}
                      placeholder="Describe the prompt you want to generate..."
                      rows={1}
                      style={{
                        height: `${promptHeightPx}px`,
                        maxHeight: `${maxPromptHeightPx}px`,
                        overflowY: promptHeightPx >= maxPromptHeightPx ? 'auto' : 'hidden',
                      }}
                      className={cn(
                        'w-full p-4 rounded-lg',
                        'bg-white dark:bg-dark-graphite border border-cream-200 dark:border-dark-border',
                        'text-gray-900 dark:text-dark-textPrimary',
                        'focus-ring focus:ring-2 focus:ring-accent-light dark:focus:ring-accent-dark transition-[box-shadow] duration-focus',
                        'resize-none',
                        'transition-[height] duration-base ease-out',
                        'placeholder:text-gray-400 dark:placeholder:text-dark-textTertiary'
                      )}
                    />

                    {(isPromptGeneratorExpanded || promptInput.trim()) && (
                      <div className="flex gap-2 mt-3">
                        <button
                          onClick={handleGenerateText}
                          disabled={isGeneratingText || !promptInput.trim()}
                          className={cn(
                            'px-4 py-2 rounded-lg text-sm font-medium',
                            'bg-accent-light dark:bg-accent-dark text-white',
                            'hover:bg-accent-light-hover dark:hover:bg-accent-dark-hover',
                            'active:bg-accent-light-active dark:active:bg-accent-dark-active',
                            'disabled:opacity-50 disabled:cursor-not-allowed',
                            'transition-colors duration-base',
                            'focus-ring focus:ring-2 focus:ring-accent-light dark:focus:ring-accent-dark transition-[box-shadow] duration-focus'
                          )}
                        >
                          {isGeneratingText ? 'Generating...' : 'Generate Prompt'}
                        </button>
                        <button
                          onClick={() => {
                            setPromptInput('')
                            setIsPromptGeneratorExpanded(false)
                            syncPromptHeight(true)
                          }}
                          className={cn(
                            'px-4 py-2 rounded-lg text-sm font-medium',
                            'bg-white dark:bg-dark-elevated border border-cream-200 dark:border-dark-border',
                            'hover:bg-cream-100 dark:hover:bg-dark-muted',
                            'text-gray-900 dark:text-dark-textPrimary',
                            'transition-colors duration-200'
                          )}
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Main Text Area */}
      <div className="flex-1 flex flex-col">
        <div className="relative flex-1 min-h-0">
          <textarea
            ref={textareaRef}
            value={inputText}
            onChange={(e) => {
              const newValue = e.target.value
              // Limit to max characters
              if (newValue.length <= MAX_CHARACTERS) {
                setInputText(newValue)
              }
            }}
            placeholder="Enter your prompt here, or use the options above to generate one..."
            maxLength={MAX_CHARACTERS}
            className={cn(
              'absolute inset-0 w-full h-full p-6 rounded-lg',
              'bg-white dark:bg-dark-graphite border border-cream-200 dark:border-dark-border',
              'text-gray-900 dark:text-dark-textPrimary text-lg',
              'focus-ring focus:ring-2 focus:ring-accent-light dark:focus:ring-accent-dark transition-[box-shadow] duration-focus',
              'resize-none font-sans',
              'placeholder:text-gray-400 dark:placeholder:text-dark-textTertiary',
              'overscroll-contain'
            )}
          />

          {/* Token Progress Indicator */}
          {showProgress && (
            <div className="absolute bottom-3 right-3 pointer-events-none">
              {/* Circular Progress */}
              <div className="relative w-10 h-10">
                <svg className="w-10 h-10 transform -rotate-90" viewBox="0 0 36 36">
                  {/* Background circle */}
                  <circle
                    cx="18"
                    cy="18"
                    r="16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="text-gray-200 dark:text-dark-border opacity-50"
                  />
                  {/* Progress circle */}
                  <circle
                    cx="18"
                    cy="18"
                    r="16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeDasharray={`${(tokenPercentage / 100) * 100.53}, 100.53`}
                    className={cn(
                      tokenPercentage >= 100
                        ? 'text-red-500 dark:text-red-400'
                        : tokenPercentage >= 90
                          ? 'text-orange-500 dark:text-orange-400'
                          : 'text-accent-light dark:text-accent-dark'
                    )}
                    strokeLinecap="round"
                  />
                </svg>
                {/* Percentage text in center */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className={cn(
                    'text-xs font-semibold',
                    tokenPercentage >= 100
                      ? 'text-red-500 dark:text-red-400'
                      : tokenPercentage >= 90
                        ? 'text-orange-500 dark:text-orange-400'
                        : 'text-gray-700 dark:text-dark-textSecondary'
                  )}>
                    {Math.round(tokenPercentage)}%
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* LLM Model Selector and Generate Button */}
        <div className="mt-4 space-y-3">
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className={cn(
              'w-full px-4 py-2 rounded-lg',
              'bg-white dark:bg-dark-graphite border border-cream-200 dark:border-dark-border',
              'text-gray-900 dark:text-dark-textPrimary',
              'focus-ring focus:ring-2 focus:ring-accent-light dark:focus:ring-accent-dark transition-[box-shadow] duration-focus'
            )}
          >
            {AVAILABLE_LLM_MODELS.map((model) => (
              <option key={model.id} value={model.id}>
                {model.label}
              </option>
            ))}
          </select>

          <button
            onClick={handleGenerateResponse}
            disabled={isLoading || !inputText.trim() || !currentPersonality}
            className={cn(
              'w-full px-6 py-3 rounded-lg text-base font-medium',
              'bg-accent-light dark:bg-accent-dark text-white',
              'hover:bg-accent-light-hover dark:hover:bg-accent-dark-hover',
              'active:bg-accent-light-active dark:active:bg-accent-dark-active',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'transition-colors duration-base',
              'focus-ring focus:ring-2 focus:ring-accent-light dark:focus:ring-accent-dark transition-[box-shadow] duration-focus'
            )}
          >
            {isLoading ? 'Generating...' : 'Generate Response'}
          </button>
        </div>
      </div>
    </div>
  )
}
