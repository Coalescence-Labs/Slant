'use client'

import { createContext, useContext, useState, useCallback, ReactNode } from 'react'
import { toast } from 'sonner'
import { ErrorDetailsDialog } from './ErrorDetailsDialog'

interface ErrorDetails {
  message: string
  stack?: string
  cause?: unknown
  context?: string
  timestamp?: string
  [key: string]: unknown
}

interface ErrorContextType {
  showError: (error: unknown, context?: string) => void
}

const ErrorContext = createContext<ErrorContextType | undefined>(undefined)

export function ErrorProvider({ children }: { children: ReactNode }) {
  const [errorDetails, setErrorDetails] = useState<ErrorDetails | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const showError = useCallback((error: unknown, context?: string) => {
    const errorObj: ErrorDetails = {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      cause: error instanceof Error ? error.cause : undefined,
      context,
      timestamp: new Date().toISOString(),
    }

    // Store error details
    setErrorDetails(errorObj)

    // Show toast with action button
    toast.error(errorObj.message, {
      description: context || 'Click "View Details" for more information',
      action: {
        label: 'View Details',
        onClick: () => setIsDialogOpen(true),
      },
      duration: 15000, // Show for 15 seconds
    })
  }, [])

  return (
    <ErrorContext.Provider value={{ showError }}>
      {children}
      <ErrorDetailsDialog
        errorDetails={errorDetails}
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
      />
    </ErrorContext.Provider>
  )
}

export function useError() {
  const context = useContext(ErrorContext)
  if (!context) {
    throw new Error('useError must be used within ErrorProvider')
  }
  return context
}
