'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  Clock,
  Flame,
  Search,
  Sparkles,
  Compass,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { evaluateOpportunityMatch, getDeadlineInfo } from '@/lib/eligibility'
import { OpportunityCard } from '@/components/OpportunityCard'
import { ProfileCompletenessBar } from '@/components/ProfileCompletenessBar'
import { OpportunityGridSkeleton } from '@/components/Skeletons'
import { EmptyState } from '@/components/EmptyState'

export default function HomePage() {
  const router = useRouter()
  const { opportunities, profile, user, isLoading } = useStore()
  const [searchQuery, setSearchQuery] = useState('')

  const activeOpportunities = useMemo(
    () => opportunities.filter((o) => o.status === 'active'),
    [opportunities]
  )

  const recommended = useMemo(() => {
    return [...activeOpportunities]
      .map((opp) => ({
        opp,
        match: evaluateOpportunityMatch(opp, profile),
      }))
      .sort((a, b) => b.match.score - a.match.score)
      .slice(0, 3)
      .map((item) => item.opp)
  }, [activeOpportunities, profile])

  const trending = useMemo(() => {
    return [...activeOpportunities]
      .sort((a, b) => (b.trending_score ?? 0) - (a.trending_score ?? 0))
      .slice(0, 3)
  }, [activeOpportunities])

  const closingSoon = useMemo(() => {
    return [...activeOpportunities]
      .filter((o) => {
        const d = getDeadlineInfo(o.deadline)
        return !d.isExpired && d.isUrgent
      })
      .sort(
        (a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
      )
      .slice(0, 3)
  }, [activeOpportunities])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = searchQuery.trim()
    router.push(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore')
  }

  return (
    <div className="space-y-12 pb-8">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-indigo-100 bg-gradient-to-br from-indigo-950 via-indigo-900 to-violet-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-white/10 px-3.5 py-1 text-xs font-medium text-indigo-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Eligibility-first opportunity discovery for students
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
              Find hackathons, internships & competitions{' '}
              <span className="text-amber-400">you actually qualify for.</span>
            </h1>

            <p className="text-base sm:text-lg text-indigo-100/90 leading-relaxed max-w-2xl">
              Stop scrolling past closed or ineligible listings. Nexora matches
              opportunities to your degree, branch, CGPA, and skills—and tracks
              every deadline in one place.
            </p>

            {/* Hero Search */}
            <form
              onSubmit={handleSearch}
              className="flex flex-col sm:flex-row gap-2.5 max-w-2xl pt-2"
            >
              <div className="relative flex-1">
                <Search className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search React internships, AI hackathons, Razorpay..."
                  className="w-full rounded-xl bg-white pl-11 pr-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-lg focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg hover:bg-amber-400 transition-colors"
              >
                Explore
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-indigo-200">
              <span>Popular:</span>
              {['Hackathon', 'Internship', 'Competition'].map((type) => (
                <Link
                  key={type}
                  href={`/explore?type=${type}`}
                  className="rounded-full border border-white/20 bg-white/10 px-3 py-1 hover:bg-white/20 transition-colors"
                >
                  {type}s
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Profile completeness nudge */}
        {user && <ProfileCompletenessBar profile={profile} compact />}

        {/* Closing Soon (<= 3 days) */}
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Closing Soon (Within 3 Days)
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Apply before these deadlines lock
                </p>
              </div>
            </div>
            <Link
              href="/explore?sort=deadline"
              className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {isLoading ? (
            <OpportunityGridSkeleton count={3} />
          ) : closingSoon.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {closingSoon.map((opp) => (
                <OpportunityCard key={opp.id} opportunity={opp} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Clock}
              title="No urgent deadlines right now"
              description="Check back soon or browse all active opportunities in Explore."
              actionLabel="Browse Explore"
              actionHref="/explore"
            />
          )}
        </section>

        {/* Recommended for You */}
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Recommended for You
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  {profile?.onboarding_completed
                    ? `Matched to ${profile.degree} • ${profile.branch}`
                    : 'Sign in & complete your profile for personalized match scores'}
                </p>
              </div>
            </div>
            <Link
              href="/explore?sort=match"
              className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              See matches <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {isLoading ? (
            <OpportunityGridSkeleton count={3} />
          ) : recommended.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {recommended.map((opp) => (
                <OpportunityCard key={opp.id} opportunity={opp} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Compass}
              title="No recommendations yet"
              description="Complete your student profile or explore all opportunities."
              actionLabel="Explore Opportunities"
              actionHref="/explore"
            />
          )}
        </section>

        {/* Trending */}
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                <Flame className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">Trending Now</h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Most bookmarked and applied by students this week
                </p>
              </div>
            </div>
            <Link
              href="/explore?sort=trending"
              className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              Explore all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {isLoading ? (
            <OpportunityGridSkeleton count={3} />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {trending.map((opp) => (
                <OpportunityCard key={opp.id} opportunity={opp} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
