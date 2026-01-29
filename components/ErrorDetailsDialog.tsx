'use client'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export interface ErrorDetails {
  message: string
  stack?: string
  cause?: unknown
  context?: string
  timestamp?: string
  [key: string]: unknown
}

export function ErrorDetailsDialog({
  errorDetails,
  isOpen,
  onClose,
}: {
  errorDetails: ErrorDetails | null
  isOpen: boolean
  onClose: () => void
}) {
  if (!errorDetails) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-red-600 dark:text-red-400">
            Error Details
          </DialogTitle>
          <DialogDescription>
            {errorDetails.context || 'An error occurred'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {/* Error Message */}
          <div>
            <h3 className="text-sm font-semibold mb-2 text-gray-900 dark:text-dark-textPrimary">
              Message
            </h3>
            <p className="text-sm text-gray-700 dark:text-dark-textSecondary bg-gray-50 dark:bg-dark-surface p-3 rounded-lg font-mono">
              {errorDetails.message}
            </p>
          </div>

          {/* Stack Trace */}
          {errorDetails.stack && (
            <div>
              <h3 className="text-sm font-semibold mb-2 text-gray-900 dark:text-dark-textPrimary">
                Stack Trace
              </h3>
              <pre className="text-xs text-gray-600 dark:text-dark-textTertiary bg-gray-50 dark:bg-dark-surface p-3 rounded-lg overflow-x-auto font-mono whitespace-pre-wrap">
                {errorDetails.stack}
              </pre>
            </div>
          )}

          {/* Cause */}
          {errorDetails.cause !== undefined && (
            <div>
              <h3 className="text-sm font-semibold mb-2 text-gray-900 dark:text-dark-textPrimary">
                Cause
              </h3>
              <pre className="text-xs text-gray-600 dark:text-dark-textTertiary bg-gray-50 dark:bg-dark-surface p-3 rounded-lg overflow-x-auto font-mono whitespace-pre-wrap">
                {typeof errorDetails.cause === 'string' 
                  ? errorDetails.cause 
                  : JSON.stringify(errorDetails.cause, null, 2)}
              </pre>
            </div>
          )}

          {/* Timestamp */}
          {errorDetails.timestamp && (
            <div className="text-xs text-gray-500 dark:text-dark-textTertiary">
              Occurred at: {new Date(errorDetails.timestamp).toLocaleString()}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
