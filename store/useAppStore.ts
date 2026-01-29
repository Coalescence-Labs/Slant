import { create } from 'zustand'
import type { Personality, Response, Insight } from '@/lib/schemas'

interface AppState {
  // Current state
  currentPersonality: Personality | null
  inputText: string
  currentResponse: Response | null
  isLoading: boolean
  error: string | null

  // Collections
  personalities: Personality[]
  responses: Response[]
  insights: Insight[]

  // UI state
  selectedComparisonId: string | null
  processedElements: Set<string> // Element IDs that have been copied
  selectedModel: string // Selected LLM model ID
  isPersonalityModalOpen: boolean
  editingPersonality: Personality | null

  // Actions
  setCurrentPersonality: (personality: Personality | null) => void
  setInputText: (text: string) => void
  setCurrentResponse: (response: Response | null) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  setPersonalities: (personalities: Personality[]) => void
  addPersonality: (personality: Personality) => void
  updatePersonality: (id: string, updates: Partial<Personality>) => void
  deletePersonality: (id: string) => void
  addResponse: (response: Response) => void
  setResponses: (responses: Response[]) => void
  addInsight: (insight: Insight) => void
  setInsights: (insights: Insight[]) => void
  setSelectedComparisonId: (id: string | null) => void
  markElementProcessed: (elementId: string) => void
  unmarkElementProcessed: (elementId: string) => void
  setSelectedModel: (modelId: string) => void
  openPersonalityModal: (personality?: Personality) => void
  closePersonalityModal: () => void
}

export const useAppStore = create<AppState>((set) => ({
  // Initial state
  currentPersonality: null,
  inputText: '',
  currentResponse: null,
  isLoading: false,
  error: null,
  personalities: [],
  responses: [],
  insights: [],
  selectedComparisonId: null,
  processedElements: new Set(),
  selectedModel: 'google/gemini-3-flash',
  isPersonalityModalOpen: false,
  editingPersonality: null,

  // Actions
  setCurrentPersonality: (personality) => set({ currentPersonality: personality }),
  setInputText: (text) => set({ inputText: text }),
  setCurrentResponse: (response) => set({ currentResponse: response }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
  setPersonalities: (personalities) => set({ personalities }),
  addPersonality: (personality) =>
    set((state) => ({ personalities: [...state.personalities, personality] })),
  updatePersonality: (id, updates) =>
    set((state) => ({
      personalities: state.personalities.map((p) => (p.id === id ? { ...p, ...updates } : p)),
      currentPersonality:
        state.currentPersonality?.id === id
          ? { ...state.currentPersonality, ...updates }
          : state.currentPersonality,
    })),
  deletePersonality: (id) =>
    set((state) => ({
      personalities: state.personalities.filter((p) => p.id !== id),
      currentPersonality: state.currentPersonality?.id === id ? null : state.currentPersonality,
    })),
  addResponse: (response) =>
    set((state) => ({ responses: [...state.responses, response] })),
  setResponses: (responses) => set({ responses }),
  addInsight: (insight) => set((state) => ({ insights: [...state.insights, insight] })),
  setInsights: (insights) => set({ insights }),
  setSelectedComparisonId: (id) => set({ selectedComparisonId: id }),
  markElementProcessed: (elementId) =>
    set((state) => ({
      processedElements: new Set(state.processedElements).add(elementId),
    })),
  unmarkElementProcessed: (elementId) =>
    set((state) => {
      const newSet = new Set(state.processedElements)
      newSet.delete(elementId)
      return { processedElements: newSet }
    }),
  setSelectedModel: (modelId) => set({ selectedModel: modelId }),
  openPersonalityModal: (personality) =>
    set({ isPersonalityModalOpen: true, editingPersonality: personality || null }),
  closePersonalityModal: () =>
    set({ isPersonalityModalOpen: false, editingPersonality: null }),
}))
