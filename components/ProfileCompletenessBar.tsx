'use client'

import Link from 'next/link'
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react'
import { calculateProfileCompleteness } from '@/lib/eligibility'
import type { StudentProfile } from '@/lib/types'

interface ProfileCompletenessBarProps {
  profile: StudentProfile | null
  compact?: boolean
}

export function ProfileCompletenessBar({
  profile,
  compact = false,
}: ProfileCompletenessBarProps) {
  const { percentage, missingFields } = calculateProfileCompleteness(profile)

  if (percentage === 100 && compact) {
    return null
  }

  const targetHref = profile?.onboarding_completed ? '/profile' : '/onboarding'
  const radius = 26
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (percentage / 100) * circumference

  return (
    <div className="glass-card rounded-2xl p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* Cyber Cyan Circular Progress Ring */}
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
            <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke="rgba(245, 247, 255, 0.12)"
                strokeWidth="5"
              />
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke="#18D5E8"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                style={{
                  filter: 'drop-shadow(0 0 8px rgba(24, 213, 232, 0.65))',
                  transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            </svg>
            <span className="absolute text-xs font-bold text-[#18D5E8]">
              {percentage}%
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {percentage === 100 ? (
                <CheckCircle2 className="h-4 w-4 text-[#18D5E8]" />
              ) : (
                <Sparkles className="h-4 w-4 text-[#18D5E8]" />
              )}
              <span className="text-sm font-semibold text-[#F5F7FF]">
                Profile Completeness: {percentage}%
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#F5F7FF]/70">
              {percentage === 100
                ? 'Your profile is complete! You are getting the sharpest eligibility & skill recommendations.'
                : `Finish your profile for better recommendations. Missing: ${missingFields
                    .slice(0, 3)
                    .join(', ')}${missingFields.length > 3 ? ` +${missingFields.length - 3} more` : ''}.`}
            </p>
          </div>
        </div>

        {percentage < 100 && (
          <Link
            href={targetHref}
            className="btn-gradient inline-flex shrink-0 items-center justify-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm font-semibold"
          >
            Complete Profile
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </div>
  )
}
