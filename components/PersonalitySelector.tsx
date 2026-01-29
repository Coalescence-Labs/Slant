'use client'

import { useState } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { cn } from '@/lib/utils'
import { motion, AnimatePresence } from 'framer-motion'
import { useError } from '@/components/ErrorProvider'
import type { Personality } from '@/lib/schemas'

export function PersonalitySelector() {
  const { showError } = useError()
  const {
    personalities,
    currentPersonality,
    setCurrentPersonality,
    openPersonalityModal,
    deletePersonality,
  } = useAppStore()
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [isCollapsed, setIsCollapsed] = useState(false)

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const isDefault = personalities.find(p => p.id === id)?.createdBy === '00000000-0000-0000-0000-000000000000'
    
    if (isDefault) {
      showError(new Error('Default personalities cannot be deleted'), 'Cannot delete default personality')
      return
    }

    if (!confirm('Are you sure you want to delete this personality?')) {
      return
    }

    setDeletingId(id)
    try {
      await fetch(`/api/personalities?id=${id}&userId=default-user`, {
        method: 'DELETE',
      })
      deletePersonality(id)
      if (currentPersonality?.id === id) {
        setCurrentPersonality(null)
      }
    } catch (error) {
      showError(error, 'Failed to delete personality')
    } finally {
      setDeletingId(null)
    }
  }

  const handleEdit = (personality: Personality, e: React.MouseEvent) => {
    e.stopPropagation()
    openPersonalityModal(personality)
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-4">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-dark-textPrimary hover:opacity-70 transition-opacity flex-shrink-0"
        >
          <span>Personalities</span>
          <motion.svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            animate={{ rotate: isCollapsed ? -90 : 0 }}
            transition={{ duration: 0.2 }}
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </motion.svg>
        </button>
        {currentPersonality && (
          <span className="text-sm text-gray-600 dark:text-dark-textSecondary truncate min-w-0">
            {currentPersonality.name}
          </span>
        )}
      </div>

      <AnimatePresence>
        {!isCollapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden rounded-lg section-gradient pt-6"
          >
            <div className="space-y-3 overflow-x-hidden px-4">
              <div className="flex justify-center">
                <button
                  onClick={() => openPersonalityModal()}
                  className={cn(
                    'px-6 py-2 text-sm font-medium rounded-lg w-[90%] max-w-xs',
                    'bg-white dark:bg-dark-elevated border border-cream-200 dark:border-dark-border',
                    'hover:bg-cream-100 dark:hover:bg-dark-muted',
                    'text-gray-600 dark:text-dark-textSecondary',
                    'opacity-70 hover:opacity-100',
                    'transition-all duration-base'
                  )}
                >
                  + New
                </button>
              </div>

              {personalities.length === 0 ? (
                <div className="text-center py-8 text-gray-500 dark:text-dark-textTertiary">
                  <p className="text-sm">No personalities yet.</p>
                  <button
                    onClick={() => openPersonalityModal()}
                    className="mt-2 text-sm text-accent-light dark:text-accent-dark hover:underline"
                  >
                    Create your first personality
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3 overflow-y-auto overscroll-contain overflow-x-hidden" style={{ height: '276px' }}>
                  {personalities.map((personality) => {
                    const isSelected = currentPersonality?.id === personality.id
                    const isDefault = personality.createdBy === '00000000-0000-0000-0000-000000000000'

                    return (
                      <motion.div
                        key={personality.id}
                        className="relative w-[90%] mx-auto group flex-shrink-0"
                        style={{ transformOrigin: 'center' }}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                      <button
                        onClick={() => {
                          setCurrentPersonality(personality)
                          setIsCollapsed(true) // Close the section when a personality is selected
                        }}
                        className={cn(
                          'w-full text-left p-3 rounded-lg border-2 transition-all duration-base',
                          'focus-ring focus:ring-2 focus:ring-accent-light dark:focus:ring-accent-dark',
                          'h-[88px] flex items-center overflow-hidden',
                          isSelected
                            ? 'border-accent-light dark:border-accent-dark bg-accent-light/10 dark:bg-accent-dark/10'
                            : 'border-cream-200 dark:border-dark-border bg-white dark:bg-dark-surface hover:border-cream-300 dark:hover:border-dark-muted'
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-semibold text-gray-900 dark:text-dark-textPrimary truncate">
                                {personality.name}
                              </h4>
                              {isDefault && (
                                <span className="text-xs px-2 py-0.5 rounded bg-gray-100 dark:bg-dark-muted text-gray-600 dark:text-dark-textTertiary">
                                  Default
                                </span>
                              )}
                            </div>
                            {personality.description && (
                              <p className="text-sm text-gray-600 dark:text-dark-textSecondary line-clamp-2">
                                {personality.description}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {isSelected && (
                              <div className="flex-shrink-0 w-5 h-5 rounded-full bg-accent-light dark:bg-accent-dark flex items-center justify-center">
                                <svg
                                  className="w-3 h-3 text-white"
                                  fill="none"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path d="M5 13l4 4L19 7" />
                                </svg>
                              </div>
                            )}
                          </div>
                        </div>
                      </button>
                      {/* Edit button - appears on hover */}
                      <button
                        onClick={(e) => handleEdit(personality, e)}
                        className={cn(
                          'absolute top-2 right-2 p-1.5 rounded',
                          'bg-white dark:bg-dark-elevated border border-cream-200 dark:border-dark-border',
                          'hover:bg-cream-100 dark:hover:bg-dark-muted',
                          'text-gray-500 dark:text-dark-textTertiary',
                          'hover:text-gray-700 dark:hover:text-dark-textSecondary',
                          'transition-all duration-base shadow-sm',
                          'opacity-0 group-hover:opacity-100'
                        )}
                        title="Edit personality"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      {/* Delete button - appears on hover for non-default personalities */}
                      {!isDefault && (
                        <button
                          onClick={(e) => handleDelete(personality.id, e)}
                          disabled={deletingId === personality.id}
                          className={cn(
                            'absolute top-2 right-12 p-1.5 rounded',
                            'bg-white dark:bg-dark-elevated border border-red-200 dark:border-red-800',
                            'hover:bg-red-50 dark:hover:bg-red-900/20',
                            'text-red-600 dark:text-red-400',
                            'transition-all duration-base shadow-sm',
                            'opacity-0 group-hover:opacity-100 disabled:opacity-50'
                          )}
                          title="Delete personality"
                        >
                          {deletingId === personality.id ? (
                            <svg
                              className="w-4 h-4 animate-spin"
                              fill="none"
                              viewBox="0 0 24 24"
                            >
                              <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                              />
                              <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                              />
                            </svg>
                          ) : (
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          )}
                        </button>
                      )}
                    </motion.div>
                  )
                })}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
