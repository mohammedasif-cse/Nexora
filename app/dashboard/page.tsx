'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  Bookmark,
  Clock,
  Kanban,
  LayoutList,
  Sparkles,
  Briefcase,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { evaluateOpportunityMatch, getDeadlineInfo } from '@/lib/eligibility'
import { APPLICATION_STATUSES, type ApplicationStatus } from '@/lib/types'
import { ProfileCompletenessBar } from '@/components/ProfileCompletenessBar'
import { OpportunityCard } from '@/components/OpportunityCard'
import { OpportunityGridSkeleton } from '@/components/Skeletons'
import { EmptyState } from '@/components/EmptyState'

type DashboardTab = 'tracker' | 'saved' | 'recommended'
type TrackerView = 'kanban' | 'list'

const STATUS_BADGE_COLORS: Record<ApplicationStatus, string> = {
  Interested: 'bg-white/10 text-[#F5F7FF]/85 border-white/20',
  Applied: 'bg-[#2196FF]/20 text-[#9ad0ff] border-[#2196FF]/45',
  Shortlisted: 'bg-[#7022FC]/25 text-[#d4b8ff] border-[#7022FC]/50',
  Selected: 'bg-[#18D5E8]/20 text-[#18D5E8] border-[#18D5E8]/50',
  Rejected: 'bg-rose-500/20 text-rose-200 border-rose-400/45',
}

export default function DashboardPage() {
  const router = useRouter()
  const {
    user,
    profile,
    opportunities,
    bookmarks,
    applications,
    isLoading,
    upsertApplicationStatus,
  } = useStore()

  const [activeTab, setActiveTab] = useState<DashboardTab>('tracker')
  const [trackerView, setTrackerView] = useState<TrackerView>('kanban')

  useEffect(() => {
    if (isLoading) return
    if (!user) {
      router.replace('/login?next=/dashboard')
    } else if (!profile) {
      router.replace('/onboarding?next=/dashboard')
    }
  }, [isLoading, user, profile, router])

  const opportunityMap = useMemo(() => {
    const map = new Map<string, (typeof opportunities)[number]>()
    for (const opp of opportunities) map.set(opp.id, opp)
    return map
  }, [opportunities])

  const trackedItems = useMemo(() => {
    return applications
      .map((app) => ({
        application: app,
        opportunity: opportunityMap.get(app.opportunity_id),
      }))
      .filter((item): item is { application: typeof item.application; opportunity: NonNullable<typeof item.opportunity> } =>
        Boolean(item.opportunity)
      )
  }, [applications, opportunityMap])

  const savedOpportunities = useMemo(() => {
    return bookmarks
      .map((b) => opportunityMap.get(b.opportunity_id))
      .filter((o): o is NonNullable<typeof o> => Boolean(o))
  }, [bookmarks, opportunityMap])

  const recommendedOpportunities = useMemo(() => {
    return [...opportunities]
      .filter((o) => o.status === 'active')
      .map((o) => ({ opp: o, match: evaluateOpportunityMatch(o, profile) }))
      .filter((x) => x.match.eligible)
      .sort((a, b) => b.match.score - a.match.score)
      .slice(0, 6)
      .map((x) => x.opp)
  }, [opportunities, profile])

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="glass-card h-24 rounded-2xl animate-pulse" />
        <OpportunityGridSkeleton count={3} />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14">
        <EmptyState
          icon={Briefcase}
          title="Sign in to view your Dashboard"
          description="Track your applications, save opportunities, and see personalized recommendations."
          actionLabel="Sign In"
          actionHref="/login"
        />
      </div>
    )
  }

  return (
    <div className="animate-page-enter mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl text-[#F5F7FF]">
            Welcome back
            {profile?.full_name ? (
              <>, <span className="italic text-[#18D5E8]">{profile.full_name.split(' ')[0]}</span></>
            ) : (
              ''
            )}
          </h1>
          <p className="text-sm text-[#F5F7FF]/65 mt-1">
            Track deadlines, update application statuses, and manage saved
            opportunities.
          </p>
        </div>
        <Link
          href="/explore"
          className="btn-gradient inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold"
        >
          Find Opportunities
        </Link>
      </div>

      {/* Profile completeness ring */}
      <div className="stagger-1">
        <ProfileCompletenessBar profile={profile} />
      </div>

      {/* Stats */}
      <div className="stagger-2 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="glass-card glass-card-hover rounded-2xl p-4">
          <p className="text-xs font-medium text-[#F5F7FF]/60">Tracked</p>
          <p className="mt-1 font-display text-3xl text-[#F5F7FF]">
            {trackedItems.length}
          </p>
        </div>
        <div className="glass-card glass-card-hover rounded-2xl p-4">
          <p className="text-xs font-medium text-[#F5F7FF]/60">Applied</p>
          <p className="mt-1 font-display text-3xl text-[#2196FF]">
            {trackedItems.filter((i) => i.application.status === 'Applied').length}
          </p>
        </div>
        <div className="glass-card glass-card-hover rounded-2xl p-4">
          <p className="text-xs font-medium text-[#F5F7FF]/60">Shortlisted / Selected</p>
          <p className="mt-1 font-display text-3xl text-[#18D5E8]">
            {
              trackedItems.filter(
                (i) =>
                  i.application.status === 'Shortlisted' ||
                  i.application.status === 'Selected'
              ).length
            }
          </p>
        </div>
        <div className="glass-card glass-card-hover rounded-2xl p-4">
          <p className="text-xs font-medium text-[#F5F7FF]/60">Saved</p>
          <p className="mt-1 font-display text-3xl text-[#d4b8ff]">
            {savedOpportunities.length}
          </p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="stagger-3 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('tracker')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
              activeTab === 'tracker'
                ? 'btn-gradient'
                : 'btn-glass text-[#F5F7FF]/75'
            }`}
          >
            <Briefcase className="h-4 w-4" />
            Applications Tracker ({trackedItems.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
              activeTab === 'saved'
                ? 'btn-gradient'
                : 'btn-glass text-[#F5F7FF]/75'
            }`}
          >
            <Bookmark className="h-4 w-4" />
            Saved ({savedOpportunities.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('recommended')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
              activeTab === 'recommended'
                ? 'btn-gradient'
                : 'btn-glass text-[#F5F7FF]/75'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            Recommended ({recommendedOpportunities.length})
          </button>
        </div>

        {activeTab === 'tracker' && (
          <div className="inline-flex rounded-full border border-white/15 bg-white/[0.04] p-1">
            <button
              type="button"
              onClick={() => setTrackerView('kanban')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                trackerView === 'kanban'
                  ? 'bg-[#2196FF]/25 text-[#18D5E8]'
                  : 'text-[#F5F7FF]/65 hover:text-[#F5F7FF]'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setTrackerView('list')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                trackerView === 'list'
                  ? 'bg-[#2196FF]/25 text-[#18D5E8]'
                  : 'text-[#F5F7FF]/65 hover:text-[#F5F7FF]'
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
              Status List
            </button>
          </div>
        )}
      </div>

      {/* Tab Content */}
      <div className="stagger-4">
        {activeTab === 'tracker' && (
          <>
            {trackedItems.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No tracked applications yet"
                description='Open any opportunity and click "Mark as Applied" or set a status to track it here.'
                actionLabel="Explore Opportunities"
                actionHref="/explore"
              />
            ) : trackerView === 'kanban' ? (
              <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin">
                {APPLICATION_STATUSES.map((status) => {
                  const colItems = trackedItems.filter(
                    (i) => i.application.status === status
                  )
                  return (
                    <div
                      key={status}
                      className="glass-card w-72 shrink-0 rounded-2xl p-3.5 flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between px-1">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE_COLORS[status]}`}
                        >
                          {status}
                        </span>
                        <span className="text-xs font-semibold text-[#F5F7FF]/60">
                          {colItems.length}
                        </span>
                      </div>

                      <div className="space-y-3">
                        {colItems.length === 0 ? (
                          <p className="rounded-xl border border-dashed border-white/15 bg-white/[0.02] py-6 text-center text-xs text-[#F5F7FF]/45">
                            No items
                          </p>
                        ) : (
                          colItems.map(({ application, opportunity }) => {
                            const deadline = getDeadlineInfo(opportunity.deadline)
                            return (
                              <div
                                key={application.opportunity_id}
                                className={`rounded-xl border bg-[#070d1c]/80 p-3.5 space-y-2.5 transition-colors ${
                                  deadline.isUrgent && !deadline.isExpired
                                    ? 'border-rose-400/40'
                                    : 'border-white/10 hover:border-[#18D5E8]/40'
                                }`}
                              >
                                <Link
                                  href={`/opportunities/${opportunity.id}`}
                                  className="block"
                                >
                                  <p className="text-xs font-medium text-[#F5F7FF]/55">
                                    {opportunity.organization}
                                  </p>
                                  <h3 className="text-sm font-semibold text-[#F5F7FF] hover:text-[#18D5E8] line-clamp-2 transition-colors">
                                    {opportunity.title}
                                  </h3>
                                </Link>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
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

                                <div>
                                  <label className="sr-only">Update status</label>
                                  <select
                                    value={application.status}
                                    onChange={(e) =>
                                      upsertApplicationStatus(
                                        opportunity.id,
                                        e.target.value as ApplicationStatus
                                      )
                                    }
                                    className="nexora-input w-full rounded-lg px-2.5 py-1.5 text-xs font-medium"
                                  >
                                    {APPLICATION_STATUSES.map((s) => (
                                      <option key={s} value={s}>
                                        Move to: {s}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                            )
                          })
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="glass-card overflow-hidden rounded-2xl">
                <div className="divide-y divide-white/10">
                  {trackedItems.map(({ application, opportunity }) => {
                    const deadline = getDeadlineInfo(opportunity.deadline)
                    return (
                      <div
                        key={application.opportunity_id}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:px-6 ${
                          deadline.isUrgent && !deadline.isExpired
                            ? 'bg-rose-500/10'
                            : ''
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/opportunities/${opportunity.id}`}
                              className="text-sm font-semibold text-[#F5F7FF] hover:text-[#18D5E8] transition-colors"
                            >
                              {opportunity.title}
                            </Link>
                            <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-xs text-[#F5F7FF]/75">
                              {opportunity.type}
                            </span>
                          </div>
                          <p className="text-xs text-[#F5F7FF]/55">
                            {opportunity.organization} • Applied{' '}
                            {new Date(application.applied_date).toLocaleDateString(
                              'en-IN',
                              { day: 'numeric', month: 'short' }
                            )}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 shrink-0">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                              deadline.isExpired
                                ? 'border-white/10 bg-white/5 text-[#F5F7FF]/45'
                                : deadline.isUrgent
                                ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                                : 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                            }`}
                          >
                            {deadline.isUrgent && !deadline.isExpired ? (
                              <AlertTriangle className="h-3.5 w-3.5" />
                            ) : (
                              <Clock className="h-3.5 w-3.5" />
                            )}
                            {deadline.label}
                          </span>

                          <select
                            value={application.status}
                            onChange={(e) =>
                              upsertApplicationStatus(
                                opportunity.id,
                                e.target.value as ApplicationStatus
                              )
                            }
                            aria-label={`Status for ${opportunity.title}`}
                            className={`rounded-full border px-3 py-1.5 text-xs font-semibold focus:outline-none ${STATUS_BADGE_COLORS[application.status]}`}
                          >
                            {APPLICATION_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'saved' && (
          <>
            {savedOpportunities.length === 0 ? (
              <EmptyState
                icon={Bookmark}
                title="No saved opportunities yet"
                description="Click the bookmark icon on any card or detail page to save it here."
                actionLabel="Browse Opportunities"
                actionHref="/explore"
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {savedOpportunities.map((opp) => (
                  <OpportunityCard key={opp.id} opportunity={opp} />
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'recommended' && (
          <>
            {recommendedOpportunities.length === 0 ? (
              <EmptyState
                icon={Sparkles}
                title="No tailored matches yet"
                description="Update your skills, degree, or preferred mode in your profile to unlock matches."
                actionLabel="Edit Profile"
                actionHref="/profile"
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {recommendedOpportunities.map((opp) => (
                  <OpportunityCard key={opp.id} opportunity={opp} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
