'use client'

import React from 'react'
import Link from 'next/link'
import {
  Bookmark,
  Clock,
  MapPin,
  Sparkles,
  Trophy,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react'
import type { Opportunity } from '@/lib/types'
import { evaluateOpportunityMatch, getDeadlineInfo } from '@/lib/eligibility'
import { useStore } from '@/lib/store'

interface OpportunityCardProps {
  opportunity: Opportunity
  showMatchBadge?: boolean
  previewMode?: boolean
}

const TYPE_STYLES: Record<Opportunity['type'], string> = {
  Hackathon: 'bg-violet-50 text-violet-700 border-violet-200',
  Internship: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Competition: 'bg-amber-50 text-amber-700 border-amber-200',
}

const MODE_LABELS: Record<string, string> = {
  remote: 'Remote',
  onsite: 'Onsite',
  hybrid: 'Hybrid',
  offline: 'Offline',
}

export function OpportunityCard({
  opportunity,
  showMatchBadge = true,
  previewMode = false,
}: OpportunityCardProps) {
  const { profile, bookmarkedIds, toggleBookmark, getApplicationForOpportunity } =
    useStore()

  const isBookmarked = bookmarkedIds.has(opportunity.id)
  const application = getApplicationForOpportunity(opportunity.id)
  const deadline = getDeadlineInfo(opportunity.deadline)
  const match = evaluateOpportunityMatch(opportunity, profile)

  const handleBookmarkClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (previewMode) return
    toggleBookmark(opportunity.id)
  }

  const cardInner = (
    <div
      className={`group relative flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        deadline.isUrgent && !deadline.isExpired
          ? 'border-rose-200 ring-1 ring-rose-100'
          : 'border-slate-200 hover:border-indigo-200'
      }`}
    >
      <div>
        {/* Top row: Org logo + Bookmark */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-sm font-bold text-white shadow-sm">
              {opportunity.logo || opportunity.organization.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-500">
                {opportunity.organization}
              </p>
              <h3 className="line-clamp-1 text-base font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                {opportunity.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={handleBookmarkClick}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark opportunity'}
            title={isBookmarked ? 'Saved' : 'Save opportunity'}
            className={`shrink-0 rounded-xl p-2 transition-colors ${
              isBookmarked
                ? 'bg-indigo-50 text-indigo-600'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
            }`}
          >
            <Bookmark
              className="h-4 w-4"
              fill={isBookmarked ? 'currentColor' : 'none'}
            />
          </button>
        </div>

        {/* Badges: Type, Mode, Deadline Countdown */}
        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${TYPE_STYLES[opportunity.type]}`}
          >
            {opportunity.type}
          </span>
          {opportunity.mode && (
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {MODE_LABELS[opportunity.mode] ?? opportunity.mode}
            </span>
          )}

          {/* Deadline countdown badge */}
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              deadline.isExpired
                ? 'border-slate-200 bg-slate-100 text-slate-500'
                : deadline.isUrgent
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            {deadline.isUrgent && !deadline.isExpired ? (
              <AlertTriangle className="h-3 w-3" />
            ) : (
              <Clock className="h-3 w-3" />
            )}
            {deadline.label}
          </span>
        </div>

        {/* Description */}
        <p className="mt-3 line-clamp-2 text-sm text-slate-600 leading-relaxed">
          {opportunity.description}
        </p>

        {/* Skills */}
        {opportunity.required_skills.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {opportunity.required_skills.slice(0, 3).map((skill) => (
              <span
                key={skill}
                className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
              >
                {skill}
              </span>
            ))}
            {opportunity.required_skills.length > 3 && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
                +{opportunity.required_skills.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Bottom meta row */}
      <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3 min-w-0 text-slate-600">
          {opportunity.stipend_or_prize && (
            <span className="inline-flex items-center gap-1 font-semibold text-slate-800 truncate">
              <Trophy className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              {opportunity.stipend_or_prize}
            </span>
          )}
          {opportunity.location && (
            <span className="hidden sm:inline-flex items-center gap-1 truncate text-slate-500">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              {opportunity.location}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {application ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700">
              <CheckCircle2 className="h-3 w-3" />
              {application.status}
            </span>
          ) : (
            showMatchBadge &&
            profile?.onboarding_completed && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                  match.eligible
                    ? 'bg-violet-50 text-violet-700'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                {match.eligible ? `${match.score}% match` : 'Check eligibility'}
              </span>
            )
          )}
        </div>
      </div>
    </div>
  )

  if (previewMode) {
    return cardInner
  }

  return (
    <Link href={`/opportunities/${opportunity.id}`} className="block h-full">
      {cardInner}
    </Link>
  )
}
