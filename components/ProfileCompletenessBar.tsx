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

  return (
    <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50/90 via-violet-50/70 to-white p-4 sm:p-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {percentage === 100 ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            ) : (
              <Sparkles className="h-4 w-4 text-indigo-600" />
            )}
            <span className="text-sm font-semibold text-slate-900">
              Profile Completeness: {percentage}%
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            {percentage === 100
              ? 'Your profile is complete! You are getting the sharpest eligibility & skill recommendations.'
              : `Finish your profile for better recommendations. Missing: ${missingFields
                  .slice(0, 3)
                  .join(', ')}${missingFields.length > 3 ? ` +${missingFields.length - 3} more` : ''}.`}
          </p>
        </div>

        {percentage < 100 && (
          <Link
            href={targetHref}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            Complete Profile
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      {/* Progress bar */}
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-indigo-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            percentage === 100
              ? 'bg-emerald-500'
              : 'bg-gradient-to-r from-indigo-600 to-violet-600'
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}
