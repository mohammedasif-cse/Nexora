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
  Interested: 'bg-slate-100 text-slate-700 border-slate-200',
  Applied: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Shortlisted: 'bg-violet-50 text-violet-700 border-violet-200',
  Selected: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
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
        <div className="h-24 rounded-2xl bg-slate-200 animate-pulse" />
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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Welcome back{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Track deadlines, update application statuses, and manage saved
            opportunities.
          </p>
        </div>
        <Link
          href="/explore"
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
        >
          Find Opportunities
        </Link>
      </div>

      {/* Profile completeness bar */}
      <ProfileCompletenessBar profile={profile} />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Tracked</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {trackedItems.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Applied</p>
          <p className="mt-1 text-2xl font-bold text-indigo-600">
            {trackedItems.filter((i) => i.application.status === 'Applied').length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Shortlisted / Selected</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {
              trackedItems.filter(
                (i) =>
                  i.application.status === 'Shortlisted' ||
                  i.application.status === 'Selected'
              ).length
            }
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Saved</p>
          <p className="mt-1 text-2xl font-bold text-violet-600">
            {savedOpportunities.length}
          </p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('tracker')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === 'tracker'
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Briefcase className="h-4 w-4" />
            Applications Tracker ({trackedItems.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === 'saved'
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Bookmark className="h-4 w-4" />
            Saved ({savedOpportunities.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('recommended')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === 'recommended'
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            Recommended ({recommendedOpportunities.length})
          </button>
        </div>

        {activeTab === 'tracker' && (
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setTrackerView('kanban')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                trackerView === 'kanban'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setTrackerView('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                trackerView === 'list'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
              Status List
            </button>
          </div>
        )}
      </div>

      {/* Tab Content */}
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
                    className="w-72 shrink-0 rounded-2xl border border-slate-200 bg-slate-100/70 p-3.5 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between px-1">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE_COLORS[status]}`}
                      >
                        {status}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {colItems.length}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {colItems.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-slate-300 bg-white/60 py-6 text-center text-xs text-slate-400">
                          No items
                        </p>
                      ) : (
                        colItems.map(({ application, opportunity }) => {
                          const deadline = getDeadlineInfo(opportunity.deadline)
                          return (
                            <div
                              key={application.opportunity_id}
                              className={`rounded-xl border bg-white p-3.5 shadow-sm space-y-2.5 ${
                                deadline.isUrgent && !deadline.isExpired
                                  ? 'border-rose-300 ring-1 ring-rose-100'
                                  : 'border-slate-200'
                              }`}
                            >
                              <Link
                                href={`/opportunities/${opportunity.id}`}
                                className="block"
                              >
                                <p className="text-xs font-medium text-slate-500">
                                  {opportunity.organization}
                                </p>
                                <h3 className="text-sm font-semibold text-slate-900 hover:text-indigo-600 line-clamp-2">
                                  {opportunity.title}
                                </h3>
                              </Link>

                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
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
                                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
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
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="divide-y divide-slate-100">
                {trackedItems.map(({ application, opportunity }) => {
                  const deadline = getDeadlineInfo(opportunity.deadline)
                  return (
                    <div
                      key={application.opportunity_id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:px-6 ${
                        deadline.isUrgent && !deadline.isExpired
                          ? 'bg-rose-50/40'
                          : ''
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/opportunities/${opportunity.id}`}
                            className="text-sm font-semibold text-slate-900 hover:text-indigo-600"
                          >
                            {opportunity.title}
                          </Link>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                            {opportunity.type}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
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
                              ? 'border-slate-200 bg-slate-100 text-slate-500'
                              : deadline.isUrgent
                              ? 'border-rose-200 bg-rose-50 text-rose-700'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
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
                          className={`rounded-xl border px-3 py-1.5 text-xs font-semibold focus:outline-none ${STATUS_BADGE_COLORS[application.status]}`}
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
  )
}
