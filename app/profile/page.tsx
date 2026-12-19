'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { User } from 'lucide-react'
import { toast } from 'sonner'
import { useStore } from '@/lib/store'
import { StudentProfileForm } from '@/components/StudentProfileForm'
import { ProfileCompletenessBar } from '@/components/ProfileCompletenessBar'
import { EmptyState } from '@/components/EmptyState'
import type { StudentProfile } from '@/lib/types'

export default function ProfilePage() {
  const router = useRouter()
  const { user, profile, isLoading, saveProfile } = useStore()
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isLoading) return
    if (!user) {
      router.replace('/login?next=/profile')
    } else if (!profile) {
      router.replace('/onboarding?next=/profile')
    }
  }, [isLoading, user, profile, router])

  const handleSave = async (values: Partial<StudentProfile>) => {
    setSubmitting(true)
    const ok = await saveProfile(values)
    setSubmitting(false)
    if (ok) {
      toast.success('Profile updated!')
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 space-y-6">
        <div className="glass-card h-24 rounded-2xl animate-pulse" />
        <div className="glass-card h-96 rounded-2xl animate-pulse" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14">
        <EmptyState
          icon={User}
          title="Sign in to edit your profile"
          description="Your academic profile powers eligibility checks and personalized recommendations."
          actionLabel="Sign In"
          actionHref="/login"
        />
      </div>
    )
  }

  return (
    <div className="animate-page-enter mx-auto max-w-3xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl text-[#F5F7FF]">
          Student <span className="italic text-[#18D5E8]">Profile</span>
        </h1>
        <p className="text-sm text-[#F5F7FF]/65 mt-1">
          Keep your degree, CGPA, skills, and preferences up to date.
        </p>
      </div>

      <div className="stagger-1">
        <ProfileCompletenessBar profile={profile} />
      </div>

      <div className="stagger-2 glass-card rounded-2xl p-6 sm:p-8">
        <StudentProfileForm
          initialProfile={profile}
          submitLabel="Save Changes"
          isSubmitting={submitting}
          onSubmit={handleSave}
        />
      </div>
    </div>
  )
}
