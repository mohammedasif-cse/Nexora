'use client'

import React, { Suspense, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Compass, Filter, Search, SlidersHorizontal, X } from 'lucide-react'
import { useStore } from '@/lib/store'
import { evaluateOpportunityMatch, getDeadlineInfo } from '@/lib/eligibility'
import {
  DEGREE_OPTIONS,
  OPPORTUNITY_MODES,
  OPPORTUNITY_TYPES,
  type OpportunityMode,
  type OpportunityType,
} from '@/lib/types'
import { OpportunityCard } from '@/components/OpportunityCard'
import { OpportunityGridSkeleton } from '@/components/Skeletons'
import { EmptyState } from '@/components/EmptyState'

type TabType = 'All' | OpportunityType
type SortOption = 'deadline' | 'match' | 'trending' | 'newest'

function ExploreContent() {
  const searchParams = useSearchParams()
  const { opportunities, profile, isLoading } = useStore()

  const initialType = (searchParams.get('type') as TabType) || 'All'
  const initialQuery = searchParams.get('q') || ''
  const initialSort = (searchParams.get('sort') as SortOption) || 'deadline'

  const [activeTab, setActiveTab] = useState<TabType>(
    ['All', ...OPPORTUNITY_TYPES].includes(initialType) ? initialType : 'All'
  )
  const [query, setQuery] = useState(initialQuery)
  const [modeFilter, setModeFilter] = useState<'all' | OpportunityMode>('all')
  const [degreeFilter, setDegreeFilter] = useState<string>('all')
  const [eligibleOnly, setEligibleOnly] = useState(false)
  const [closingSoonOnly, setClosingSoonOnly] = useState(false)
  const [sortBy, setSortBy] = useState<SortOption>(initialSort)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()

    const list = opportunities.filter((opp) => {
      if (opp.status !== 'active') return false
      if (activeTab !== 'All' && opp.type !== activeTab) return false
      if (modeFilter !== 'all' && opp.mode !== modeFilter) return false

      if (
        degreeFilter !== 'all' &&
        opp.eligible_degrees.length > 0 &&
        !opp.eligible_degrees.includes('All') &&
        !opp.eligible_degrees.includes(degreeFilter)
      ) {
        return false
      }

      if (closingSoonOnly) {
        const d = getDeadlineInfo(opp.deadline)
        if (d.isExpired || !d.isUrgent) return false
      }

      if (eligibleOnly && profile?.onboarding_completed) {
        const match = evaluateOpportunityMatch(opp, profile)
        if (!match.eligible) return false
      }

      if (q) {
        const haystack = `${opp.title} ${opp.organization} ${opp.description} ${opp.required_skills.join(' ')} ${opp.location}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }

      return true
    })

    return list.sort((a, b) => {
      if (sortBy === 'deadline') {
        return new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
      }
      if (sortBy === 'match') {
        return (
          evaluateOpportunityMatch(b, profile).score -
          evaluateOpportunityMatch(a, profile).score
        )
      }
      if (sortBy === 'trending') {
        return (b.trending_score ?? 0) - (a.trending_score ?? 0)
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })
  }, [
    activeTab,
    closingSoonOnly,
    degreeFilter,
    eligibleOnly,
    modeFilter,
    opportunities,
    profile,
    query,
    sortBy,
  ])

  const resetFilters = () => {
    setActiveTab('All')
    setQuery('')
    setModeFilter('all')
    setDegreeFilter('all')
    setEligibleOnly(false)
    setClosingSoonOnly(false)
    setSortBy('deadline')
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Explore Opportunities
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Filter hackathons, internships, and competitions by eligibility, mode,
            and deadline.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500">
          {filtered.length} {filtered.length === 1 ? 'opportunity' : 'opportunities'} found
        </span>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(['All', ...OPPORTUNITY_TYPES] as TabType[]).map((tab) => {
          const active = activeTab === tab
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab === 'All' ? 'All Opportunities' : `${tab}s`}
            </button>
          )
        })}
      </div>

      {/* Search & Filters bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, company, skills..."
              className="w-full rounded-xl border border-slate-300 pl-10 pr-8 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="md:col-span-2">
            <select
              value={modeFilter}
              onChange={(e) =>
                setModeFilter(e.target.value as 'all' | OpportunityMode)
              }
              aria-label="Filter by mode"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">All Modes</option>
              {OPPORTUNITY_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={degreeFilter}
              onChange={(e) => setDegreeFilter(e.target.value)}
              aria-label="Filter by degree"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">All Degrees</option>
              {DEGREE_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <div className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5">
              <SlidersHorizontal className="h-4 w-4 text-slate-400 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort opportunities"
                className="w-full bg-transparent text-sm focus:outline-none"
              >
                <option value="deadline">Sort: Deadline Soonest</option>
                <option value="match">Sort: Best Match</option>
                <option value="trending">Sort: Trending</option>
                <option value="newest">Sort: Newest</option>
              </select>
            </div>
          </div>
        </div>

        {/* Toggle pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setClosingSoonOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                closingSoonOnly
                  ? 'border-rose-300 bg-rose-50 text-rose-700'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Filter className="h-3 w-3" />
              Closing within 3 days
            </button>

            {profile?.onboarding_completed && (
              <button
                type="button"
                onClick={() => setEligibleOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  eligibleOnly
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                Eligible for me only
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-medium text-slate-500 hover:text-indigo-600"
          >
            Reset filters
          </button>
        </div>
      </div>

      {/* Results */}
      {isLoading ? (
        <OpportunityGridSkeleton count={6} />
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((opp) => (
            <OpportunityCard key={opp.id} opportunity={opp} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Compass}
          title="No matching opportunities"
          description="Try clearing a filter or searching with broader keywords."
          actionLabel="Reset All Filters"
          onAction={resetFilters}
        />
      )}
    </div>
  )
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-8"><OpportunityGridSkeleton count={6} /></div>}>
      <ExploreContent />
    </Suspense>
  )
}
