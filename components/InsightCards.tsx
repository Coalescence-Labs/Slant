'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useError } from '@/components/ErrorProvider'
import { motion } from 'framer-motion'
import { useAppStore } from '@/store/useAppStore'
import { cn } from '@/lib/utils'
import type { Insight } from '@/lib/schemas'

export function InsightCards() {
  const { showError } = useError()
  const { currentResponse, responses, insights, setInsights, selectedComparisonId, setSelectedComparisonId } = useAppStore()
  const [descriptionInsight, setDescriptionInsight] = useState<Insight | null>(null)
  const [comparisonInsight, setComparisonInsight] = useState<Insight | null>(null)

  // Load insights when response changes
  useEffect(() => {
    if (!currentResponse) {
      setDescriptionInsight(null)
      setComparisonInsight(null)
      return
    }

    const fetchInsights = async () => {
      try {
        const response = await fetch(`/api/insights?responseId=${currentResponse.id}`)
        if (response.ok) {
          const data = await response.json()
          const loadedInsights: Insight[] = data.insights || []

          const desc = loadedInsights.find((i) => i.type === 'description')
          const comp = loadedInsights.find((i) => i.type === 'comparison')

          setDescriptionInsight(desc || null)
          setComparisonInsight(comp || null)
        }
      } catch (error) {
        console.error('Error fetching insights:', error)
      }
    }

    fetchInsights()
  }, [currentResponse])

  const handleGenerateComparison = async () => {
    if (!currentResponse || !selectedComparisonId) return

    try {
      const response = await fetch('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          responseId1: currentResponse.id,
          responseId2: selectedComparisonId,
        }),
      })

      if (!response.ok) throw new Error('Failed to generate comparison')

      const { insight } = await response.json()
      setComparisonInsight(insight)
      setInsights([...insights, insight])
      toast.success('Comparison generated successfully')
    } catch (error) {
      console.error('Error generating comparison:', error)
      showError(error, 'Failed to generate personality comparison')
    }
  }

  const availableResponses = responses.filter((r) => r.id !== currentResponse?.id)

  return (
    <div className="min-h-screen flex flex-col gap-8 p-8 md:p-12 bg-cream-50 dark:bg-dark-surface">
      {/* Card 1: Personality Description */}
      {descriptionInsight && (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className={cn(
            'w-full p-8 rounded-lg',
            'bg-white dark:bg-dark-elevated',
            'border border-cream-200 dark:border-dark-border',
            'shadow-sm'
          )}
        >
          <h2 className="text-2xl font-sans font-bold mb-4 text-gray-900 dark:text-dark-textPrimary">
            Personality Description
          </h2>
          <div className="prose prose-lg dark:prose-invert max-w-none">
            <p className="text-gray-700 dark:text-dark-textSecondary leading-relaxed whitespace-pre-wrap">
              {descriptionInsight.content}
            </p>
          </div>
        </motion.div>
      )}

      {/* Card 2: Persona Comparison */}
      {currentResponse && availableResponses.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className={cn(
            'w-full p-8 rounded-lg',
            'bg-white dark:bg-dark-elevated',
            'border border-cream-200 dark:border-dark-border',
            'shadow-sm'
          )}
        >
          <h2 className="text-2xl font-sans font-bold mb-4 text-gray-900 dark:text-dark-textPrimary">
            Persona Comparison
          </h2>

          {comparisonInsight ? (
            <div className="prose prose-lg dark:prose-invert max-w-none">
              <p className="text-gray-700 dark:text-dark-textSecondary leading-relaxed whitespace-pre-wrap">
                {comparisonInsight.content}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-dark-textSecondary mb-2">
                  Compare with:
                </label>
                <select
                  value={selectedComparisonId || ''}
                  onChange={(e) => setSelectedComparisonId(e.target.value || null)}
                  className={cn(
                    'w-full px-4 py-2 rounded-lg',
                    'bg-white dark:bg-dark-graphite border border-cream-200 dark:border-dark-border',
                    'text-gray-900 dark:text-dark-textPrimary',
                    'focus-ring focus:ring-2 focus:ring-accent-light dark:focus:ring-accent-dark transition-[box-shadow] duration-focus'
                  )}
                >
                  <option value="">Select a response to compare...</option>
                  {availableResponses.map((r) => (
                    <option key={r.id} value={r.id}>
                      Response from {new Date(r.createdAt).toLocaleDateString()}
                    </option>
                  ))}
                </select>
              </div>
              {selectedComparisonId && (
                <button
                  onClick={handleGenerateComparison}
                  className={cn(
                    'px-6 py-3 rounded-lg font-medium',
                    'bg-accent-light dark:bg-accent-dark text-white',
                    'hover:bg-accent-light-hover dark:hover:bg-accent-dark-hover',
                    'active:bg-accent-light-active dark:active:bg-accent-dark-active',
                    'transition-colors duration-base',
                    'focus-ring focus:ring-2 focus:ring-accent-light dark:focus:ring-accent-dark transition-[box-shadow] duration-focus'
                  )}
                >
                  Generate Comparison
                </button>
              )}
            </div>
          )}
        </motion.div>
      )}

      {/* Empty State */}
      {!descriptionInsight && !currentResponse && (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-gray-400 dark:text-dark-textTertiary text-lg">
            Generate a response to see insights here
          </p>
        </div>
      )}
    </div>
  )
}
