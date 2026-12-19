'use client'

import React, { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { AlertCircle, ArrowRight, Lock, Mail, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { useStore } from '@/lib/store'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'

function LoginContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const nextPath = searchParams.get('next') || '/dashboard'
  const urlError = searchParams.get('error')

  const { user, profile, isLoading, isDemoMode, signInDemo } = useStore()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [authError, setAuthError] = useState<string | null>(
    urlError ? 'Authentication failed. Please try again.' : null
  )
  const [signupNotice, setSignupNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!isLoading && user) {
      if (!profile) {
        router.replace(`/onboarding?next=${encodeURIComponent(nextPath)}`)
      } else {
        router.replace(nextPath)
      }
    }
  }, [isLoading, user, profile, nextPath, router])

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthError(null)
    setSignupNotice(null)

    if (!email.trim()) {
      setAuthError('Please enter your email address.')
      return
    }

    if (isDemoMode || !isSupabaseConfigured()) {
      signInDemo(email, mode === 'signup')
      toast.success(mode === 'signup' ? 'Account created!' : 'Signed in!')
      router.push(
        mode === 'signup'
          ? `/onboarding?next=${encodeURIComponent(nextPath)}`
          : nextPath
      )
      return
    }

    if (password.length < 6) {
      setAuthError('Password must be at least 6 characters.')
      return
    }

    setLoading(true)
    try {
      const supabase = createClient()

      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
          },
        })
        if (error) {
          setAuthError(error.message)
          toast.error(error.message)
          return
        }
        if (data.session) {
          toast.success('Account created!')
          router.push(`/onboarding?next=${encodeURIComponent(nextPath)}`)
        } else {
          setSignupNotice(
            `Confirmation email sent to ${email.trim()}. Verify your email to continue.`
          )
          toast.success('Check your email to confirm your account.')
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (error) {
          setAuthError(error.message)
          toast.error(error.message)
          return
        }
        if (data.user) {
          const { data: prof } = await supabase
            .from('profiles')
            .select('id')
            .eq('id', data.user.id)
            .maybeSingle()
          toast.success('Signed in!')
          router.push(
            prof ? nextPath : `/onboarding?next=${encodeURIComponent(nextPath)}`
          )
        }
      }
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleAuth = async () => {
    setAuthError(null)
    if (isDemoMode || !isSupabaseConfigured()) {
      signInDemo('student@college.edu', true)
      router.push(`/onboarding?next=${encodeURIComponent(nextPath)}`)
      return
    }

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
      },
    })
    if (error) {
      setAuthError(error.message)
      toast.error(error.message)
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white font-bold">
            N
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              {mode === 'login' ? 'Welcome back to Nexora' : 'Create your student account'}
            </h1>
            <p className="text-xs text-slate-500">
              Eligibility-first hackathons, internships & competitions
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-medium">
          <button
            type="button"
            onClick={() => {
              setMode('login')
              setAuthError(null)
            }}
            className={`rounded-lg py-2 transition-colors ${
              mode === 'login'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup')
              setAuthError(null)
            }}
            className={`rounded-lg py-2 transition-colors ${
              mode === 'signup'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sign up
          </button>
        </div>

        {authError && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{authError}</span>
          </div>
        )}

        {signupNotice && (
          <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs text-indigo-800">
            {signupNotice}
          </div>
        )}

        <form onSubmit={handleEmailAuth} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Student Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </div>

          {!isDemoMode && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 transition-all"
          >
            {loading
              ? 'Please wait...'
              : mode === 'signup'
              ? 'Create Account'
              : 'Sign In'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200" />
          OR
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <button
          type="button"
          onClick={handleGoogleAuth}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <Sparkles className="h-4 w-4 text-indigo-600" />
          Continue with Google
        </button>

        {isDemoMode && (
          <p className="mt-4 text-center text-xs text-slate-400">
            Running in local demo fallback (Supabase keys not set).
          </p>
        )}
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-12"><div className="h-96 rounded-2xl bg-white border border-slate-200 animate-pulse" /></div>}>
      <LoginContent />
    </Suspense>
  )
}
