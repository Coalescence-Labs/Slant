import type { Metadata } from 'next'
import { satoshi, inter } from '@/lib/fonts'
import { ThemeProvider } from '@/components/theme-provider'
import { ErrorProvider } from '@/components/ErrorProvider'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

export const metadata: Metadata = {
  title: 'AI Persona Visualizer',
  description: 'Explore how different AI personalities process the same text',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${satoshi.variable} ${inter.variable}`} suppressHydrationWarning>
      <body className={`${satoshi.variable} ${inter.variable} font-sans bg-white dark:bg-dark-bg text-gray-900 dark:text-dark-textPrimary transition-colors duration-200`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <ErrorProvider>
            {children}
            <Toaster />
          </ErrorProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
