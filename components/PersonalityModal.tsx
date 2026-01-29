'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { useError } from '@/components/ErrorProvider'
import { motion, AnimatePresence } from 'framer-motion'
import { useAppStore } from '@/store/useAppStore'
import { cn } from '@/lib/utils'
import type { Personality } from '@/lib/schemas'

export function PersonalityModal() {
  const { showError } = useError()
  const {
    isPersonalityModalOpen,
    editingPersonality,
    closePersonalityModal,
    addPersonality,
    updatePersonality,
    personalities,
    setPersonalities,
  } = useAppStore()

  const [name, setName] = useState('')
  const [systemPrompt, setSystemPrompt] = useState('')
  const [description, setDescription] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isPersonalityModalOpen) {
      // Store the current scroll position
      const scrollY = window.scrollY
      // Lock body scroll
      document.body.style.position = 'fixed'
      document.body.style.top = `-${scrollY}px`
      document.body.style.width = '100%'
      document.body.style.overflow = 'hidden'

      return () => {
        // Restore body scroll
        document.body.style.position = ''
        document.body.style.top = ''
        document.body.style.width = ''
        document.body.style.overflow = ''
        // Restore scroll position
        window.scrollTo(0, scrollY)
      }
    }
  }, [isPersonalityModalOpen])

  // Reset form when modal opens/closes or editing personality changes
  useEffect(() => {
    if (isPersonalityModalOpen) {
      if (editingPersonality) {
        setName(editingPersonality.name)
        setSystemPrompt(editingPersonality.systemPrompt)
        setDescription(editingPersonality.description || '')
      } else {
        setName('')
        setSystemPrompt('')
        setDescription('')
      }
    }
  }, [isPersonalityModalOpen, editingPersonality])

  const handleGenerateFromDescription = async () => {
    if (!description.trim()) return

    setIsGenerating(true)
    try {
      const response = await fetch('/api/personalities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name || 'New Personality',
          description,
          generateFromDescription: true,
          userId: 'default-user', // In production, get from auth
        }),
      })

      if (!response.ok) throw new Error('Failed to generate personality')

      const { personality } = await response.json()
      setSystemPrompt(personality.systemPrompt)
      toast.success('Personality prompt generated')
    } catch (error) {
      console.error('Error generating personality:', error)
      showError(error, 'Failed to generate personality from description')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSave = async () => {
    if (!name.trim() || !systemPrompt.trim()) return

    setIsSaving(true)
    try {
      if (editingPersonality) {
        // Update existing
        const response = await fetch('/api/personalities', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingPersonality.id,
            name,
            systemPrompt,
            description: description || undefined,
            userId: 'default-user',
          }),
        })

        if (!response.ok) throw new Error('Failed to update personality')

        const { personality } = await response.json()
        updatePersonality(personality.id, personality)
        toast.success('Personality updated successfully')
      } else {
        // Create new
        const response = await fetch('/api/personalities', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            systemPrompt,
            description: description || undefined,
            userId: 'default-user',
          }),
        })

        if (!response.ok) throw new Error('Failed to create personality')

        const { personality } = await response.json()
        addPersonality(personality)
        toast.success('Personality created successfully')
      }

      closePersonalityModal()
    } catch (error) {
      console.error('Error saving personality:', error)
      showError(error, 'Failed to save personality')
    } finally {
      setIsSaving(false)
    }
  }

  if (!isPersonalityModalOpen) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closePersonalityModal}
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className={cn(
            'relative w-full max-w-2xl max-h-[90vh] overflow-y-auto',
            'bg-white dark:bg-dark-elevated rounded-lg shadow-xl',
            'border border-cream-200 dark:border-dark-border',
            'p-6 md:p-8',
            'overscroll-contain' // Prevent scroll chaining to body
          )}
        >
          <h2 className="text-2xl font-sans font-bold mb-6 text-gray-900 dark:text-dark-textPrimary">
            {editingPersonality ? 'Edit Personality' : 'Create Personality'}
          </h2>

          <div className="space-y-6">
            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-dark-textSecondary mb-2">
                Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Friendly Chef"
                className={cn(
                  'w-full px-4 py-2 rounded-lg',
                  'bg-white dark:bg-dark-graphite border border-cream-200 dark:border-dark-border',
                  'text-gray-900 dark:text-dark-textPrimary',
                  'focus-ring focus:ring-2 focus:ring-accent-light dark:focus:ring-accent-dark transition-[box-shadow] duration-focus'
                )}
              />
            </div>

            {/* Description (for AI generation) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-dark-textSecondary mb-2">
                Description (for AI generation)
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., Friendly chef who loves puns and cooking tips"
                rows={3}
                className={cn(
                  'w-full px-4 py-2 rounded-lg',
                  'bg-white dark:bg-dark-graphite border border-cream-200 dark:border-dark-border',
                  'text-gray-900 dark:text-dark-textPrimary',
                  'focus-ring focus:ring-2 focus:ring-accent-light dark:focus:ring-accent-dark transition-[box-shadow] duration-focus',
                  'resize-none'
                )}
              />
              <button
                onClick={handleGenerateFromDescription}
                disabled={isGenerating || !description.trim()}
                className={cn(
                  'mt-2 px-4 py-2 rounded-lg text-sm font-medium',
                  'bg-sage-500 dark:bg-slate-dark text-white',
                  'hover:bg-sage-600 dark:hover:bg-slate-500',
                  'disabled:opacity-50 disabled:cursor-not-allowed',
                  'transition-colors duration-base'
                )}
              >
                {isGenerating ? 'Generating...' : 'Generate with AI'}
              </button>
            </div>

            {/* System Prompt */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-dark-textSecondary mb-2">
                System Prompt *
              </label>
              <textarea
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                placeholder="You are a friendly chef who loves puns..."
                rows={8}
                className={cn(
                  'w-full px-4 py-2 rounded-lg font-mono text-sm',
                  'bg-white dark:bg-dark-graphite border border-cream-200 dark:border-dark-border',
                  'text-gray-900 dark:text-dark-textPrimary',
                  'focus-ring focus:ring-2 focus:ring-accent-light dark:focus:ring-accent-dark transition-[box-shadow] duration-focus',
                  'resize-none'
                )}
              />
            </div>

            {/* Actions */}
            <div className="flex gap-3 justify-end pt-4 border-t border-cream-200 dark:border-dark-border">
              <button
                onClick={closePersonalityModal}
                className={cn(
                  'px-6 py-2 rounded-lg font-medium',
                  'bg-white dark:bg-dark-surface border border-cream-200 dark:border-dark-border',
                  'hover:bg-cream-100 dark:hover:bg-dark-muted',
                  'text-gray-900 dark:text-dark-textPrimary',
                  'transition-colors duration-base'
                )}
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving || !name.trim() || !systemPrompt.trim()}
                className={cn(
                  'px-6 py-2 rounded-lg font-medium',
                  'bg-accent-light dark:bg-accent-dark text-white',
                  'hover:bg-accent-light-hover dark:hover:bg-accent-dark-hover',
                  'active:bg-accent-light-active dark:active:bg-accent-dark-active',
                  'disabled:opacity-50 disabled:cursor-not-allowed',
                  'transition-colors duration-base'
                )}
              >
                {isSaving ? 'Saving...' : editingPersonality ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
