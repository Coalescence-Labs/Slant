'use client'

import { useEffect } from 'react'
import { toast } from 'sonner'
import { useError } from '@/components/ErrorProvider'
import { useAppStore } from '@/store/useAppStore'
import { InputPanel } from '@/components/InputPanel'
import { OutputPanel } from '@/components/OutputPanel'
import { InsightCards } from '@/components/InsightCards'
import { PersonalityModal } from '@/components/PersonalityModal'
import { DarkModeToggle } from '@/components/DarkModeToggle'
import { cn } from '@/lib/utils'

// Force dynamic rendering - this page uses client-side state and shouldn't be prerendered
export const dynamic = 'force-dynamic'

export default function Home() {
  const { showError } = useError()
  const {
    inputText,
    currentPersonality,
    personalities,
    setPersonalities,
    setCurrentPersonality,
    setCurrentResponse,
    setLoading,
    isLoading,
    openPersonalityModal,
  } = useAppStore()

  // Load personalities on mount
  useEffect(() => {
    const loadPersonalities = async () => {
      try {
        const response = await fetch('/api/personalities?userId=default-user')
        if (response.ok) {
          const { personalities: loadedPersonalities } = await response.json()
          setPersonalities(loadedPersonalities)

          // Set first personality as default if none selected
          if (loadedPersonalities.length > 0 && !currentPersonality) {
            setCurrentPersonality(loadedPersonalities[0])
          }
        }
      } catch (error) {
        console.error('Error loading personalities:', error)
        showError(error, 'Failed to load personalities')
      }
    }

    // Only run on client side
    if (typeof window !== 'undefined') {
      loadPersonalities()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Empty deps - only run once on mount

  return (
    <main className="min-h-screen">
      {/* Section 1: Split-Screen Input/Output */}
      <section className="h-screen flex flex-col md:flex-row scroll-snap-section">
        {/* Left Half: Input Panel */}
        <div className="w-full md:w-1/2 h-1/2 md:h-full overflow-hidden">
          <InputPanel />
        </div>

        {/* Right Half: Output Panel */}
        <div className="w-full md:w-1/2 h-1/2 md:h-full overflow-hidden border-t md:border-t-0 md:border-l border-cream-200 dark:border-dark-border">
          <OutputPanel />
        </div>

        {/* Dark Mode Toggle */}
        <DarkModeToggle />
      </section>

      {/* Section 2: Insight Cards */}
      <section className="min-h-screen scroll-snap-section">
        <InsightCards />
      </section>

      {/* Personality Modal */}
      <PersonalityModal />
    </main>
  )
}
