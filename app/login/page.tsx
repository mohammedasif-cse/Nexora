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
    <div className="animate-page-enter mx-auto flex min-h-[calc(100vh-10rem)] max-w-md items-center px-4 py-12">
      <div className="glass-card w-full rounded-2xl p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#7022FC] to-[#2196FF] text-[#F5F7FF] font-bold shadow-[0_0_18px_rgba(112,34,252,0.45)]">
            N
          </div>
          <div>
            <h1 className="font-display text-2xl text-[#F5F7FF]">
              {mode === 'login' ? (
                <>Welcome back to <span className="italic text-[#18D5E8]">Nexora</span></>
              ) : (
                <>Create your <span className="italic text-[#18D5E8]">student</span> account</>
              )}
            </h1>
            <p className="text-xs text-[#F5F7FF]/60">
              Eligibility-first hackathons, internships & competitions
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 rounded-full border border-white/10 bg-white/[0.04] p-1 text-sm font-medium">
          <button
            type="button"
            onClick={() => {
              setMode('login')
              setAuthError(null)
            }}
            className={`rounded-full py-2 transition-all ${
              mode === 'login'
                ? 'bg-gradient-to-r from-[#7022FC] to-[#2196FF] text-[#F5F7FF] shadow-sm'
                : 'text-[#F5F7FF]/65 hover:text-[#F5F7FF]'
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
            className={`rounded-full py-2 transition-all ${
              mode === 'signup'
                ? 'bg-gradient-to-r from-[#7022FC] to-[#2196FF] text-[#F5F7FF] shadow-sm'
                : 'text-[#F5F7FF]/65 hover:text-[#F5F7FF]'
            }`}
          >
            Sign up
          </button>
        </div>

        {authError && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{authError}</span>
          </div>
        )}

        {signupNotice && (
          <div className="mt-4 rounded-xl border border-[#18D5E8]/40 bg-[#18D5E8]/15 px-3.5 py-2.5 text-xs text-[#18D5E8]">
            {signupNotice}
          </div>
        )}

        <form onSubmit={handleEmailAuth} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#F5F7FF]/80 mb-1.5">
              Student Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#F5F7FF]/45" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                className="nexora-input w-full rounded-xl pl-10 pr-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {!isDemoMode && (
            <div>
              <label className="block text-sm font-medium text-[#F5F7FF]/80 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#F5F7FF]/45" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="nexora-input w-full rounded-xl pl-10 pr-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-gradient flex w-full items-center justify-center gap-2 py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            {loading
              ? 'Please wait...'
              : mode === 'signup'
              ? 'Create Account'
              : 'Sign In'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-[#F5F7FF]/45">
          <div className="h-px flex-1 bg-white/10" />
          OR
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <button
          type="button"
          onClick={handleGoogleAuth}
          className="btn-glass flex w-full items-center justify-center gap-2 py-2.5 text-sm font-medium"
        >
          <Sparkles className="h-4 w-4 text-[#18D5E8]" />
          Continue with Google
        </button>

        {isDemoMode && (
          <p className="mt-4 text-center text-xs text-[#F5F7FF]/50">
            Running in local demo fallback (Supabase keys not set).
          </p>
        )}
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-12"><div className="glass-card h-96 rounded-2xl animate-pulse" /></div>}>
      <LoginContent />
    </Suspense>
  )
}
