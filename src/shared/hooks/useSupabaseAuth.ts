'use client'

import * as React from 'react'
import type { User } from '@supabase/supabase-js'
import { getSupabaseBrowserClient, isSupabaseConfigured } from '@/shared/utils/supabase/client'

type AuthMode = 'sign-in' | 'sign-up'

export function useSupabaseAuth() {
  const [user, setUser] = React.useState<User | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [submitting, setSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string>()
  const configured = isSupabaseConfigured()
  const isEmailConfirmed = Boolean(user?.email_confirmed_at)

  React.useEffect(() => {
    if (!configured) {
      setLoading(false)
      return
    }

    const client = getSupabaseBrowserClient()
    if (!client) {
      setLoading(false)
      return
    }

    let isActive = true

    client.auth.getUser().then(({ data, error: getUserError }) => {
      if (!isActive) {
        return
      }

      if (getUserError) {
        setError(getUserError.message)
      }
      setUser(data.user ?? null)
      setLoading(false)
    })

    const { data } = client.auth.onAuthStateChange((_event, session) => {
      if (!isActive) {
        return
      }
      setUser(session?.user ?? null)
    })

    return () => {
      isActive = false
      data.subscription.unsubscribe()
    }
  }, [configured])

  const authWithEmail = React.useCallback(
    async (mode: AuthMode, email: string, password: string) => {
      if (!configured) {
        setError('Supabase 环境变量未配置')
        return
      }

      const client = getSupabaseBrowserClient()
      if (!client) {
        setError('Supabase Client 初始化失败')
        return
      }

      setSubmitting(true)
      setError(undefined)

      try {
        if (mode === 'sign-in') {
          const { error: signInError } = await client.auth.signInWithPassword({ email, password })
          if (signInError) {
            throw signInError
          }
          return
        }

        const emailRedirectTo = typeof window !== 'undefined' ? `${window.location.origin}/form` : undefined
        const { error: signUpError } = await client.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo,
          },
        })
        if (signUpError) {
          throw signUpError
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : '认证失败')
      } finally {
        setSubmitting(false)
      }
    },
    [configured],
  )

  const signIn = React.useCallback(
    async (email: string, password: string) => {
      await authWithEmail('sign-in', email, password)
    },
    [authWithEmail],
  )

  const signUp = React.useCallback(
    async (email: string, password: string) => {
      await authWithEmail('sign-up', email, password)
    },
    [authWithEmail],
  )

  const signOut = React.useCallback(async () => {
    const client = getSupabaseBrowserClient()
    if (!client) {
      return
    }

    setSubmitting(true)
    setError(undefined)
    try {
      const { error: signOutError } = await client.auth.signOut()
      if (signOutError) {
        throw signOutError
      }
      setUser(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : '退出失败')
    } finally {
      setSubmitting(false)
    }
  }, [])

  return {
    configured,
    user,
    loading,
    isEmailConfirmed,
    submitting,
    error,
    signIn,
    signUp,
    signOut,
    clearError: () => setError(undefined),
  }
}
