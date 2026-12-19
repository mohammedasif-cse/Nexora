'use client'

import React, { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { useStore } from '@/lib/store'
import { StudentProfileForm } from '@/components/StudentProfileForm'
import type { StudentProfile } from '@/lib/types'

function OnboardingContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const nextPath = searchParams.get('next') || '/dashboard'

  const { user, profile, isLoading, saveProfile } = useStore()
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isLoading) return
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent('/onboarding')}`)
      return
    }
    if (profile) {
      router.replace(nextPath)
    }
  }, [isLoading, user, profile, nextPath, router])

  const handleComplete = async (values: Partial<StudentProfile>) => {
    setSubmitting(true)
    const ok = await saveProfile({ ...values, onboarding_completed: true })
    setSubmitting(false)
    if (ok) {
      toast.success('Profile ready! Showing your personalized matches.')
      router.push(nextPath)
    }
  }

  if (isLoading || !user || profile) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="h-96 rounded-2xl border border-slate-200 bg-white animate-pulse" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-8 space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          <Sparkles className="h-3.5 w-3.5" />
          Step 1 of 1 — Student Onboarding
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Tell us about your academic profile
        </h1>
        <p className="text-sm text-slate-600">
          Nexora uses your degree, branch, skills, and preferences to filter out
          ineligible listings and rank the best opportunities for you.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <StudentProfileForm
          initialProfile={null}
          submitLabel="Save & Continue"
          isSubmitting={submitting}
          onSubmit={handleComplete}
        />
      </div>
    </div>
  )
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-12"><div className="h-96 rounded-2xl border border-slate-200 bg-white animate-pulse" /></div>}>
      <OnboardingContent />
    </Suspense>
  )
}
