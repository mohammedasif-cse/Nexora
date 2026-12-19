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
  Hackathon: 'bg-[#7022FC]/20 text-[#d4b8ff] border-[#7022FC]/45',
  Internship: 'bg-[#2196FF]/20 text-[#9ad0ff] border-[#2196FF]/45',
  Competition: 'bg-[#18D5E8]/15 text-[#8ff3fc] border-[#18D5E8]/40',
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
      className={`glass-card glass-card-hover group relative flex h-full flex-col justify-between rounded-2xl p-5 ${
        deadline.isUrgent && !deadline.isExpired
          ? 'border-rose-400/40 ring-1 ring-rose-500/20'
          : ''
      }`}
    >
      <div>
        {/* Top row: Org logo + Bookmark */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#7022FC] to-[#2196FF] text-sm font-bold text-[#F5F7FF] shadow-[0_0_18px_rgba(112,34,252,0.4)]">
              {opportunity.logo || opportunity.organization.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[#F5F7FF]/60">
                {opportunity.organization}
              </p>
              <h3 className="line-clamp-1 text-base font-semibold text-[#F5F7FF] group-hover:text-[#18D5E8] transition-colors">
                {opportunity.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={handleBookmarkClick}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark opportunity'}
            title={isBookmarked ? 'Saved' : 'Save opportunity'}
            className={`shrink-0 rounded-full p-2 transition-colors ${
              isBookmarked
                ? 'bg-[#18D5E8]/20 text-[#18D5E8] border border-[#18D5E8]/40'
                : 'text-[#F5F7FF]/50 hover:bg-white/10 hover:text-[#F5F7FF]'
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
            <span className="inline-flex items-center rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-0.5 text-xs font-medium text-[#F5F7FF]/75">
              {MODE_LABELS[opportunity.mode] ?? opportunity.mode}
            </span>
          )}

          {/* Deadline countdown badge */}
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              deadline.isExpired
                ? 'border-white/10 bg-white/5 text-[#F5F7FF]/45'
                : deadline.isUrgent
                ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                : 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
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
        <p className="mt-3 line-clamp-2 text-sm text-[#F5F7FF]/70 leading-relaxed">
          {opportunity.description}
        </p>

        {/* Skills */}
        {opportunity.required_skills.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {opportunity.required_skills.slice(0, 3).map((skill) => (
              <span
                key={skill}
                className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 text-xs font-medium text-[#F5F7FF]/80"
              >
                {skill}
              </span>
            ))}
            {opportunity.required_skills.length > 3 && (
              <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 text-xs text-[#F5F7FF]/55">
                +{opportunity.required_skills.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Bottom meta row */}
      <div className="mt-4 pt-3.5 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3 min-w-0 text-[#F5F7FF]/70">
          {opportunity.stipend_or_prize && (
            <span className="inline-flex items-center gap-1 font-semibold text-[#F5F7FF] truncate">
              <Trophy className="h-3.5 w-3.5 text-[#18D5E8] shrink-0" />
              {opportunity.stipend_or_prize}
            </span>
          )}
          {opportunity.location && (
            <span className="hidden sm:inline-flex items-center gap-1 truncate text-[#F5F7FF]/55">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              {opportunity.location}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {application ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#2196FF]/45 bg-[#2196FF]/20 px-2.5 py-0.5 font-semibold text-[#9ad0ff]">
              <CheckCircle2 className="h-3 w-3" />
              {application.status}
            </span>
          ) : (
            showMatchBadge &&
            profile?.onboarding_completed && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold ${
                  match.eligible
                    ? match.score >= 80
                      ? 'border-[#18D5E8]/50 bg-[#18D5E8]/15 text-[#18D5E8]'
                      : 'border-[#7022FC]/50 bg-[#7022FC]/20 text-[#d4b8ff]'
                    : 'border-white/15 bg-white/[0.06] text-[#F5F7FF]/60'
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
