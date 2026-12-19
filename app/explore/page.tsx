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
    <div className="animate-page-enter mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl text-[#F5F7FF]">
            Explore <span className="italic text-[#18D5E8]">Opportunities</span>
          </h1>
          <p className="text-sm text-[#F5F7FF]/65 mt-1">
            Filter hackathons, internships, and competitions by eligibility, mode,
            and deadline.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full border border-[#18D5E8]/30 bg-[#18D5E8]/10 px-3 py-1 text-xs font-medium text-[#18D5E8]">
          {filtered.length} {filtered.length === 1 ? 'opportunity' : 'opportunities'} found
        </span>
      </div>

      {/* Category Tabs */}
      <div className="stagger-1 flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {(['All', ...OPPORTUNITY_TYPES] as TabType[]).map((tab) => {
          const active = activeTab === tab
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                active
                  ? 'btn-gradient'
                  : 'btn-glass text-[#F5F7FF]/75'
              }`}
            >
              {tab === 'All' ? 'All Opportunities' : `${tab}s`}
            </button>
          )
        })}
      </div>

      {/* Search & Filters bar */}
      <div className="stagger-2 glass-card rounded-2xl p-4 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#F5F7FF]/45" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, company, skills..."
              className="nexora-input w-full rounded-xl pl-10 pr-8 py-2.5 text-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-3 text-[#F5F7FF]/45 hover:text-[#F5F7FF]"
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
              className="nexora-input w-full rounded-xl px-3 py-2.5 text-sm"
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
              className="nexora-input w-full rounded-xl px-3 py-2.5 text-sm"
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
            <div className="nexora-input flex items-center gap-2 rounded-xl px-3 py-2.5">
              <SlidersHorizontal className="h-4 w-4 text-[#18D5E8] shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort opportunities"
                className="w-full bg-transparent text-sm text-[#F5F7FF] focus:outline-none"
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
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold transition-all ${
                closingSoonOnly
                  ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                  : 'border-white/15 bg-white/[0.04] text-[#F5F7FF]/70 hover:bg-white/[0.08]'
              }`}
            >
              <Filter className="h-3 w-3" />
              Closing within 3 days
            </button>

            {profile?.onboarding_completed && (
              <button
                type="button"
                onClick={() => setEligibleOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold transition-all ${
                  eligibleOnly
                    ? 'border-[#18D5E8]/55 bg-[#18D5E8]/20 text-[#18D5E8]'
                    : 'border-white/15 bg-white/[0.04] text-[#F5F7FF]/70 hover:bg-white/[0.08]'
                }`}
              >
                Eligible for me only
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-medium text-[#F5F7FF]/60 hover:text-[#18D5E8] transition-colors"
          >
            Reset filters
          </button>
        </div>
      </div>

      {/* Results */}
      <div className="stagger-3">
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
