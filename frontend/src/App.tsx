/**
 * Application root: providers + router + global error boundary.
 */

import { Component, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '@/features/auth'
import { AppRoutes } from '@/routes'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
})

class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  override state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  override render() {
    const { error } = this.state as { error: Error | null }
    if (error) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
          <h1 className="text-lg font-bold text-destructive-700">Terjadi kesalahan</h1>
          <pre className="max-w-xl rounded-md bg-neutral-100 p-4 text-xs text-neutral-700 whitespace-pre-wrap break-all">
            {error.message}
          </pre>
          <button
            className="rounded-md bg-primary-600 px-4 py-2 text-sm text-white hover:bg-primary-700"
            onClick={() => { this.setState({ error: null }); window.location.href = '/dashboard' }}
          >
            Kembali ke Dashboard
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
