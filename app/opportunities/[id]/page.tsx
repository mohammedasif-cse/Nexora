'use client'

import React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  MapPin,
  Sparkles,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { evaluateOpportunityMatch, getDeadlineInfo } from '@/lib/eligibility'
import {
  APPLICATION_STATUSES,
  isValidHttpsUrl,
  type ApplicationStatus,
} from '@/lib/types'
import { DetailPageSkeleton } from '@/components/Skeletons'
import { EmptyState } from '@/components/EmptyState'

export default function OpportunityDetailPage() {
  const params = useParams<{ id: string }>()
  const {
    opportunities,
    profile,
    isLoading,
    bookmarkedIds,
    toggleBookmark,
    getApplicationForOpportunity,
    markAsApplied,
    upsertApplicationStatus,
  } = useStore()

  if (isLoading) {
    return <DetailPageSkeleton />
  }

  const opportunity = opportunities.find((o) => o.id === params.id)

  if (!opportunity) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          icon={AlertTriangle}
          title="Opportunity not found"
          description="This listing may have been removed or the link is invalid."
          actionLabel="Back to Explore"
          actionHref="/explore"
        />
      </div>
    )
  }

  const isBookmarked = bookmarkedIds.has(opportunity.id)
  const application = getApplicationForOpportunity(opportunity.id)
  const deadline = getDeadlineInfo(opportunity.deadline)
  const match = evaluateOpportunityMatch(opportunity, profile)
  const hasValidApplyUrl = isValidHttpsUrl(opportunity.apply_url)

  const handleMarkAsApplied = async () => {
    if (!hasValidApplyUrl) return
    await markAsApplied(opportunity.id)
    window.open(opportunity.apply_url, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="animate-page-enter mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <Link
        href="/explore"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F5F7FF]/65 hover:text-[#18D5E8] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Explore
      </Link>

      {/* Urgent <= 3 days banner */}
      {deadline.isUrgent && !deadline.isExpired && (
        <div className="flex items-center gap-3 rounded-2xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-rose-200 backdrop-blur-md">
          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-300" />
          <div className="text-sm">
            <span className="font-semibold">Closing soon!</span> Applications
            close in <strong>{deadline.label}</strong> (
            {new Date(opportunity.deadline).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
            ).
          </div>
        </div>
      )}

      {/* Main header card */}
      <div className="stagger-1 glass-card rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7022FC] to-[#2196FF] text-lg font-bold text-[#F5F7FF] shadow-[0_0_24px_rgba(112,34,252,0.45)]">
              {opportunity.logo || opportunity.organization.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-medium text-[#F5F7FF]/60">
                {opportunity.organization}
              </p>
              <h1 className="mt-0.5 font-display text-3xl sm:text-4xl text-[#F5F7FF]">
                {opportunity.title}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#7022FC]/45 bg-[#7022FC]/20 px-3 py-1 text-xs font-semibold text-[#d4b8ff]">
                  {opportunity.type}
                </span>
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-xs font-medium text-[#F5F7FF]/80 capitalize">
                  {opportunity.mode}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
                    deadline.isExpired
                      ? 'border-white/10 bg-white/5 text-[#F5F7FF]/45'
                      : deadline.isUrgent
                      ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                      : 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  {deadline.label}
                </span>
              </div>
            </div>
          </div>

          {/* Actions: Bookmark + Mark as Applied */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => toggleBookmark(opportunity.id)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition-all ${
                isBookmarked
                  ? 'border-[#18D5E8]/55 bg-[#18D5E8]/15 text-[#18D5E8]'
                  : 'btn-glass'
              }`}
            >
              <Bookmark
                className="h-4 w-4"
                fill={isBookmarked ? 'currentColor' : 'none'}
              />
              {isBookmarked ? 'Saved' : 'Bookmark'}
            </button>

            <button
              type="button"
              onClick={handleMarkAsApplied}
              disabled={deadline.isExpired || !hasValidApplyUrl}
              className="btn-gradient inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {!hasValidApplyUrl
                ? 'Registration link unavailable'
                : application
                ? 'Applied — Open Link'
                : 'Mark as Applied'}
              {hasValidApplyUrl && <ExternalLink className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Application Tracker quick bar */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
          <div className="text-sm text-[#F5F7FF]/80">
            {application ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#18D5E8]">
                <CheckCircle2 className="h-4 w-4" />
                Tracked on your Dashboard as <strong>{application.status}</strong>
              </span>
            ) : (
              <span>Want to track this before applying?</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-[#F5F7FF]/55">Status:</label>
            <select
              value={application?.status ?? ''}
              onChange={(e) => {
                const val = e.target.value as ApplicationStatus
                if (val) upsertApplicationStatus(opportunity.id, val)
              }}
              className="nexora-input rounded-full px-3 py-1.5 text-xs font-medium"
            >
              <option value="" disabled>
                Add to tracker...
              </option>
              {APPLICATION_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick facts grid */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
            <p className="text-xs text-[#F5F7FF]/55 flex items-center gap-1.5">
              <Trophy className="h-3.5 w-3.5 text-[#18D5E8]" />
              Stipend / Prize
            </p>
            <p className="mt-1 text-sm font-semibold text-[#F5F7FF]">
              {opportunity.stipend_or_prize || 'Unpaid / Recognition'}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
            <p className="text-xs text-[#F5F7FF]/55 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#2196FF]" />
              Location
            </p>
            <p className="mt-1 text-sm font-semibold text-[#F5F7FF]">
              {opportunity.location || 'Remote'}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
            <p className="text-xs text-[#F5F7FF]/55 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#d4b8ff]" />
              Start Date
            </p>
            <p className="mt-1 text-sm font-semibold text-[#F5F7FF]">
              {opportunity.start_date
                ? new Date(opportunity.start_date).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                : 'See official page'}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
            <p className="text-xs text-[#F5F7FF]/55 flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-emerald-300" />
              Team Size
            </p>
            <p className="mt-1 text-sm font-semibold text-[#F5F7FF]">
              {opportunity.team_size_min === opportunity.team_size_max
                ? `${opportunity.team_size_min} ${
                    opportunity.team_size_min === 1 ? 'Individual' : 'Members'
                  }`
                : `${opportunity.team_size_min}–${opportunity.team_size_max} Members`}
            </p>
          </div>
        </div>
      </div>

      {/* Details + Eligibility */}
      <div className="stagger-2 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-2xl text-[#F5F7FF]">
              About this <span className="italic text-[#18D5E8]">Opportunity</span>
            </h2>
            <p className="text-sm text-[#F5F7FF]/75 leading-relaxed whitespace-pre-line">
              {opportunity.description}
            </p>
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-2xl text-[#F5F7FF]">Required Skills</h2>
            <div className="flex flex-wrap gap-2">
              {opportunity.required_skills.map((skill) => {
                const matched = match.matchedSkills.includes(skill)
                return (
                  <span
                    key={skill}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium ${
                      matched
                        ? 'border-[#18D5E8]/50 bg-[#18D5E8]/15 text-[#18D5E8]'
                        : 'border-white/15 bg-white/[0.05] text-[#F5F7FF]/80'
                    }`}
                  >
                    {matched && <CheckCircle2 className="h-3 w-3" />}
                    {skill}
                  </span>
                )
              })}
            </div>
          </div>
        </div>

        {/* Eligibility sidebar */}
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#F5F7FF] flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-[#18D5E8]" />
                Eligibility Criteria
              </h2>
              {profile?.onboarding_completed && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    match.eligible
                      ? 'border-[#18D5E8]/50 bg-[#18D5E8]/15 text-[#18D5E8]'
                      : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                  }`}
                >
                  {match.eligible ? (
                    <>
                      <Sparkles className="h-3 w-3" /> {match.score}% Match
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3 w-3" /> Ineligible
                    </>
                  )}
                </span>
              )}
            </div>

            {profile?.onboarding_completed && match.reasons.length > 0 && (
              <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-200 space-y-1">
                {match.reasons.map((r) => (
                  <p key={r}>• {r}</p>
                ))}
              </div>
            )}

            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-[#F5F7FF]/55">
                  Eligible Degrees
                </dt>
                <dd className="mt-0.5 font-medium text-[#F5F7FF]/90">
                  {opportunity.eligible_degrees.join(', ') || 'All Degrees'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#F5F7FF]/55">
                  Eligible Branches
                </dt>
                <dd className="mt-0.5 font-medium text-[#F5F7FF]/90">
                  {opportunity.eligible_branches.join(', ') || 'All Branches'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#F5F7FF]/55">
                  Eligible Years
                </dt>
                <dd className="mt-0.5 font-medium text-[#F5F7FF]/90">
                  {opportunity.eligible_years.length > 0
                    ? opportunity.eligible_years.map((y) => `Year ${y}`).join(', ')
                    : 'All Years'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#F5F7FF]/55">
                  Minimum CGPA
                </dt>
                <dd className="mt-0.5 font-medium text-[#F5F7FF]/90">
                  {opportunity.min_cgpa > 0
                    ? `${opportunity.min_cgpa} / 10`
                    : 'No minimum CGPA'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  )
}
