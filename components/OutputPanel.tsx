'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAppStore } from '@/store/useAppStore'
import { cn } from '@/lib/utils'

interface CopyableElement {
  id: string
  text: string
  type: 'text' | 'code'
}

export function OutputPanel() {
  const {
    currentResponse,
    currentPersonality,
    personalities,
    setCurrentPersonality,
    processedElements,
    markElementProcessed,
    unmarkElementProcessed,
    selectedModel,
  } = useAppStore()

  const [copyableElements, setCopyableElements] = useState<CopyableElement[]>([])
  const [undoElementId, setUndoElementId] = useState<string | null>(null)
  const undoTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Parse output text into copyable elements (simple implementation)
  useEffect(() => {
    if (!currentResponse?.outputText) {
      setCopyableElements([])
      return
    }

    const text = currentResponse.outputText
    const elements: CopyableElement[] = []
    let currentId = 0

    // Split by paragraphs and code blocks
    // First, handle code blocks
    const codeBlockRegex = /```(\w+)?\n?([\s\S]*?)```/g
    const parts: Array<{ type: 'text' | 'code'; content: string; index: number }> = []
    let lastIndex = 0
    let match

    while ((match = codeBlockRegex.exec(text)) !== null) {
      // Add text before code block
      if (match.index > lastIndex) {
        const textContent = text.slice(lastIndex, match.index)
        if (textContent.trim()) {
          parts.push({ type: 'text', content: textContent, index: match.index })
        }
      }

      // Add code block
      parts.push({ type: 'code', content: match[2] || match[0], index: match.index })

      lastIndex = codeBlockRegex.lastIndex
    }

    // Add remaining text
    if (lastIndex < text.length) {
      const textContent = text.slice(lastIndex)
      if (textContent.trim()) {
        parts.push({ type: 'text', content: textContent, index: lastIndex })
      }
    }

    // If no code blocks, split by paragraphs
    if (parts.length === 0) {
      const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim())
      paragraphs.forEach((para, idx) => {
        elements.push({
          id: `text-${idx}`,
          text: para.trim(),
          type: 'text',
        })
      })
    } else {
      // Convert parts to elements
      parts.forEach((part, idx) => {
        if (part.type === 'code') {
          elements.push({
            id: `code-${idx}`,
            text: part.content,
            type: 'code',
          })
        } else {
          // Split text parts by paragraphs
          const paragraphs = part.content.split(/\n\s*\n/).filter((p) => p.trim())
          paragraphs.forEach((para, paraIdx) => {
            elements.push({
              id: `text-${idx}-${paraIdx}`,
              text: para.trim(),
              type: 'text',
            })
          })
        }
      })
    }

    // Fallback: if still no elements, use entire text
    if (elements.length === 0) {
      elements.push({
        id: 'text-0',
        text: text,
        type: 'text',
      })
    }

    setCopyableElements(elements)
  }, [currentResponse?.outputText])

  const handleCopy = async (elementId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      markElementProcessed(elementId)

      // Clear existing undo timeout
      if (undoTimeoutRef.current) {
        clearTimeout(undoTimeoutRef.current)
      }

      // Set undo element and auto-dismiss after 5 seconds
      setUndoElementId(elementId)
      undoTimeoutRef.current = setTimeout(() => {
        setUndoElementId(null)
      }, 5000)
    } catch (error) {
      console.error('Failed to copy:', error)
    }
  }

  const handleUndo = useCallback((elementId: string) => {
    unmarkElementProcessed(elementId)
    setUndoElementId(null)
    if (undoTimeoutRef.current) {
      clearTimeout(undoTimeoutRef.current)
      undoTimeoutRef.current = null
    }
  }, [unmarkElementProcessed])

  // Keyboard shortcut for undo (Cmd/Ctrl+Z)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z' && undoElementId) {
        e.preventDefault()
        handleUndo(undoElementId)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [undoElementId, handleUndo])

  if (!currentResponse) {
    return (
      <div className="h-full flex items-center justify-center bg-white dark:bg-dark-bg p-8 md:p-12">
        <p className="text-gray-400 dark:text-dark-textTertiary text-lg font-sans">
          Generate a response to see it here
        </p>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-white dark:bg-dark-bg p-8 md:p-12 relative">
      {/* Personality Selector */}
      <div className="mb-6 flex justify-end">
        <select
          value={currentPersonality?.id || ''}
          onChange={(e) => {
            const personality = personalities.find((p) => p.id === e.target.value)
            setCurrentPersonality(personality || null)
          }}
          className={cn(
            'px-4 py-2 rounded-lg text-sm',
            'bg-white dark:bg-dark-graphite border border-gray-200 dark:border-dark-border',
            'text-gray-900 dark:text-dark-textPrimary',
            'focus-ring focus:ring-2 focus:ring-accent-light dark:focus:ring-accent-dark transition-[box-shadow] duration-focus'
          )}
        >
          <option value="">Select personality...</option>
          {personalities.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Output Content */}
      <div className="flex-1 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="prose prose-lg dark:prose-invert max-w-none font-sans"
        >
          {copyableElements.map((element) => {
            const isProcessed = processedElements.has(element.id)
            const showUndo = undoElementId === element.id

            return (
              <div
                key={element.id}
                className={cn(
                  'relative group mb-4',
                  isProcessed && 'opacity-60 transition-opacity duration-300'
                )}
              >
                {element.type === 'code' ? (
                  <pre className="bg-gray-100 dark:bg-dark-elevated p-4 rounded-lg overflow-x-auto border dark:border-dark-border">
                    <code className="text-sm dark:text-dark-textPrimary">{element.text}</code>
                  </pre>
                ) : (
                  <p className="text-gray-900 dark:text-dark-textPrimary leading-relaxed">
                    {element.text}
                  </p>
                )}

                {/* Copy Button */}
                <button
                  onClick={() => handleCopy(element.id, element.text)}
                  className={cn(
                    'absolute top-2 right-2 px-3 py-1 text-xs rounded',
                    'bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border',
                    'opacity-0 group-hover:opacity-100 transition-opacity',
                    'hover:bg-gray-50 dark:hover:bg-dark-muted',
                    'text-gray-900 dark:text-dark-textPrimary',
                    'focus-ring focus:ring-2 focus:ring-accent-light dark:focus:ring-accent-dark transition-[box-shadow] duration-focus'
                  )}
                  aria-label="Copy text"
                >
                  Copy
                </button>

                {/* Undo Button */}
                <AnimatePresence>
                  {showUndo && (
                    <motion.button
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      onClick={() => handleUndo(element.id)}
                      className={cn(
                        'absolute top-2 right-2 px-3 py-1 text-xs rounded',
                        'bg-accent-light dark:bg-accent-dark text-white',
                        'hover:bg-accent-light-hover dark:hover:bg-accent-dark-hover',
                        'active:bg-accent-light-active dark:active:bg-accent-dark-active',
                        'transition-colors duration-base',
                        'focus-ring focus:ring-2 focus:ring-accent-light dark:focus:ring-accent-dark transition-[box-shadow] duration-focus'
                      )}
                      aria-label="Undo copy"
                    >
                      Undo
                    </motion.button>
                  )}
                </AnimatePresence>

                {/* Copy Indicator */}
                {isProcessed && !showUndo && (
                  <div className="absolute top-2 right-2 px-2 py-1 text-xs rounded bg-green-100 dark:bg-green-900/30 dark:border dark:border-green-800/50 text-green-800 dark:text-green-400">
                    Copied ✓
                  </div>
                )}
              </div>
            )
          })}
        </motion.div>
      </div>
    </div>
  )
}
