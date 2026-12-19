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
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <Link
        href="/explore"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Explore
      </Link>

      {/* Urgent <= 3 days banner */}
      {deadline.isUrgent && !deadline.isExpired && (
        <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-800">
          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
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
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-lg font-bold text-white shadow-sm">
              {opportunity.logo || opportunity.organization.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">
                {opportunity.organization}
              </p>
              <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold text-slate-900">
                {opportunity.title}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  {opportunity.type}
                </span>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 capitalize">
                  {opportunity.mode}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
                    deadline.isExpired
                      ? 'border-slate-200 bg-slate-100 text-slate-500'
                      : deadline.isUrgent
                      ? 'border-rose-200 bg-rose-50 text-rose-700'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700'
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
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                isBookmarked
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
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
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-indigo-700 hover:to-violet-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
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
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
          <div className="text-sm text-slate-700">
            {application ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-indigo-700">
                <CheckCircle2 className="h-4 w-4" />
                Tracked on your Dashboard as <strong>{application.status}</strong>
              </span>
            ) : (
              <span>Want to track this before applying?</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-500">Status:</label>
            <select
              value={application?.status ?? ''}
              onChange={(e) => {
                const val = e.target.value as ApplicationStatus
                if (val) upsertApplicationStatus(opportunity.id, val)
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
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
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Trophy className="h-3.5 w-3.5 text-amber-500" />
              Stipend / Prize
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {opportunity.stipend_or_prize || 'Unpaid / Recognition'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-indigo-500" />
              Location
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {opportunity.location || 'Remote'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-violet-500" />
              Start Date
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {opportunity.start_date
                ? new Date(opportunity.start_date).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                : 'See official page'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-emerald-600" />
              Team Size
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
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
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-lg font-bold text-slate-900">
              About this Opportunity
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {opportunity.description}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-lg font-bold text-slate-900">Required Skills</h2>
            <div className="flex flex-wrap gap-2">
              {opportunity.required_skills.map((skill) => {
                const matched = match.matchedSkills.includes(skill)
                return (
                  <span
                    key={skill}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium ${
                      matched
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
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
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-indigo-600" />
                Eligibility Criteria
              </h2>
              {profile?.onboarding_completed && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    match.eligible
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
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
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 space-y-1">
                {match.reasons.map((r) => (
                  <p key={r}>• {r}</p>
                ))}
              </div>
            )}

            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  Eligible Degrees
                </dt>
                <dd className="mt-0.5 font-medium text-slate-800">
                  {opportunity.eligible_degrees.join(', ') || 'All Degrees'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  Eligible Branches
                </dt>
                <dd className="mt-0.5 font-medium text-slate-800">
                  {opportunity.eligible_branches.join(', ') || 'All Branches'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  Eligible Years
                </dt>
                <dd className="mt-0.5 font-medium text-slate-800">
                  {opportunity.eligible_years.length > 0
                    ? opportunity.eligible_years.map((y) => `Year ${y}`).join(', ')
                    : 'All Years'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  Minimum CGPA
                </dt>
                <dd className="mt-0.5 font-medium text-slate-800">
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
