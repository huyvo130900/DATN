import { Provider } from 'react-redux'
import { Toaster } from 'sonner'
import { store } from './store'
import { AppRouter } from './router'
import { useEffect, useState } from 'react'
import { useAppDispatch, useAppSelector } from './hooks'
import { fetchCurrentUser } from '@/features/auth/slice'
import { ThemeProvider, useTheme } from '@/components/theme/theme-provider'
import { ConfirmProvider } from '@/components/ui/confirm-dialog'

function ThemedToaster() {
  const { theme } = useTheme()
  return <Toaster theme={theme} position="top-right" richColors closeButton />
}

function AuthInitializer({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch()
  const { accessToken, user } = useAppSelector((state) => state.auth)
  const [checkingAuth, setCheckingAuth] = useState(!!accessToken && !user)

  useEffect(() => {
    if (accessToken && !user) {
      dispatch(fetchCurrentUser()).finally(() => setCheckingAuth(false))
    } else {
      setCheckingAuth(false)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 border-2 border-muted border-t-primary rounded-full animate-spin" />
      </div>
    )
  }

  return <>{children}</>
}

export function AppProviders() {
  return (
    <ThemeProvider>
      <ThemedToaster />
      <Provider store={store}>
        <ConfirmProvider>
          <AuthInitializer>
            <AppRouter />
          </AuthInitializer>
        </ConfirmProvider>
      </Provider>
    </ThemeProvider>
  )
}