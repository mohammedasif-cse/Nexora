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
        <div className="glass-card h-96 rounded-2xl animate-pulse" />
      </div>
    )
  }

  return (
    <div className="animate-page-enter mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-8 space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#18D5E8]/40 bg-[#18D5E8]/10 px-3.5 py-1 text-xs font-semibold text-[#18D5E8]">
          <Sparkles className="h-3.5 w-3.5" />
          Step 1 of 1 — Student Onboarding
        </div>
        <h1 className="font-display text-3xl sm:text-4xl text-[#F5F7FF]">
          Tell us about your <span className="italic text-[#18D5E8]">academic</span> profile
        </h1>
        <p className="text-sm text-[#F5F7FF]/65">
          Nexora uses your degree, branch, skills, and preferences to filter out
          ineligible listings and rank the best opportunities for you.
        </p>
      </div>

      <div className="stagger-1 glass-card rounded-2xl p-6 sm:p-8">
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
    <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-12"><div className="glass-card h-96 rounded-2xl animate-pulse" /></div>}>
      <OnboardingContent />
    </Suspense>
  )
}
