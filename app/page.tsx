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
    <div className="animate-page-enter space-y-14 pb-12">
      {/* Hero with Animated Orbit SVG & Pulsing Try Now Circle */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Copy & Search */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#18D5E8]/35 bg-[#18D5E8]/10 px-4 py-1.5 text-xs font-medium text-[#18D5E8] backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5" />
                Eligibility-first opportunity discovery for students
              </div>

              <h1 className="font-display text-4xl leading-[1.06] text-[#F5F7FF] sm:text-6xl lg:text-[4rem]">
                Find hackathons, internships & competitions{' '}
                <span className="italic text-[#18D5E8]">
                  you actually qualify for.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#F5F7FF]/70 leading-relaxed max-w-2xl">
                Stop scrolling past closed or ineligible listings. Nexora matches
                opportunities to your degree, branch, CGPA, and skills—and tracks
                every deadline in one place.
              </p>

              {/* Hero Search */}
              <form
                onSubmit={handleSearch}
                className="flex flex-col sm:flex-row gap-3 max-w-2xl pt-2"
              >
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-3.5 h-5 w-5 text-[#F5F7FF]/45" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search React internships, AI hackathons, Razorpay..."
                    className="nexora-input w-full rounded-full pl-12 pr-5 py-3 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="btn-gradient inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-semibold"
                >
                  Explore
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs text-[#F5F7FF]/60">
                <span>Popular:</span>
                {['Hackathon', 'Internship', 'Competition'].map((type) => (
                  <Link
                    key={type}
                    href={`/explore?type=${type}`}
                    className="btn-glass px-3.5 py-1 text-xs font-medium text-[#F5F7FF]/85"
                  >
                    {type}s
                  </Link>
                ))}
              </div>
            </div>

            {/* Right Animated Orbit SVG + Pulsing "Try Now" Circle */}
            <div className="lg:col-span-5 flex items-center justify-center">
              <div className="relative flex h-72 w-72 sm:h-80 sm:w-80 items-center justify-center">
                <svg
                  viewBox="0 0 320 320"
                  className="h-full w-full"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="orbitGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#7022FC" stopOpacity="0.85" />
                      <stop offset="50%" stopColor="#2196FF" stopOpacity="0.65" />
                      <stop offset="100%" stopColor="#18D5E8" stopOpacity="0.9" />
                    </linearGradient>
                    <linearGradient id="orbitGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#18D5E8" stopOpacity="0.8" />
                      <stop offset="100%" stopColor="#7022FC" stopOpacity="0.25" />
                    </linearGradient>
                  </defs>

                  {/* Outer rotating orbit ring */}
                  <g className="orbit-spin">
                    <circle
                      cx="160"
                      cy="160"
                      r="142"
                      fill="none"
                      stroke="url(#orbitGrad1)"
                      strokeWidth="1.25"
                      strokeDasharray="6 8"
                    />
                    <circle cx="160" cy="18" r="4.5" fill="#18D5E8" className="dot-twinkle" />
                    <circle cx="302" cy="160" r="4" fill="#7022FC" className="dot-twinkle" style={{ animationDelay: '0.8s' }} />
                    <circle cx="160" cy="302" r="4" fill="#2196FF" className="dot-twinkle" style={{ animationDelay: '1.6s' }} />
                  </g>

                  {/* Middle counter-rotating orbit ring */}
                  <g className="orbit-spin-reverse">
                    <circle
                      cx="160"
                      cy="160"
                      r="106"
                      fill="none"
                      stroke="url(#orbitGrad2)"
                      strokeWidth="1.2"
                      strokeDasharray="4 6"
                    />
                    <line x1="72" y1="102" x2="248" y2="218" stroke="#2196FF" strokeOpacity="0.25" strokeWidth="1" />
                    <line x1="248" y1="102" x2="72" y2="218" stroke="#7022FC" strokeOpacity="0.25" strokeWidth="1" />
                    <circle cx="72" cy="102" r="4" fill="#2196FF" className="dot-twinkle" style={{ animationDelay: '0.4s' }} />
                    <circle cx="248" cy="102" r="3.5" fill="#18D5E8" className="dot-twinkle" style={{ animationDelay: '1.2s' }} />
                    <circle cx="248" cy="218" r="4" fill="#7022FC" className="dot-twinkle" style={{ animationDelay: '2s' }} />
                    <circle cx="72" cy="218" r="3.5" fill="#18D5E8" className="dot-twinkle" style={{ animationDelay: '2.4s' }} />
                  </g>

                  {/* Inner subtle ring */}
                  <circle
                    cx="160"
                    cy="160"
                    r="72"
                    fill="none"
                    stroke="rgba(24, 213, 232, 0.25)"
                    strokeWidth="1"
                  />
                </svg>

                {/* Pulsing Glowing "Try Now" Circle Button */}
                <Link
                  href="/explore"
                  className="try-now-pulse absolute flex h-28 w-28 flex-col items-center justify-center rounded-full bg-gradient-to-br from-[#7022FC] via-[#2196FF] to-[#18D5E8] text-center text-[#F5F7FF] transition-transform hover:scale-105"
                >
                  <span className="font-display text-2xl italic leading-none">
                    Try Now
                  </span>
                  <span className="mt-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#F5F7FF]/90">
                    Match <ArrowRight className="h-3 w-3" />
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Profile completeness nudge */}
        {user && (
          <div className="stagger-1">
            <ProfileCompletenessBar profile={profile} compact />
          </div>
        )}

        {/* Closing Soon (<= 3 days) */}
        <section className="stagger-2 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-rose-400/40 bg-rose-500/15 text-rose-300">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-2xl sm:text-3xl text-[#F5F7FF]">
                  Closing <span className="italic text-[#18D5E8]">Soon</span> (Within 3 Days)
                </h2>
                <p className="text-xs sm:text-sm text-[#F5F7FF]/60">
                  Apply before these deadlines lock
                </p>
              </div>
            </div>
            <Link
              href="/explore?sort=deadline"
              className="text-sm font-semibold text-[#18D5E8] hover:text-[#2196FF] inline-flex items-center gap-1 transition-colors"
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
        <section className="stagger-3 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#7022FC]/45 bg-[#7022FC]/20 text-[#d4b8ff]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-2xl sm:text-3xl text-[#F5F7FF]">
                  Recommended <span className="italic text-[#18D5E8]">for You</span>
                </h2>
                <p className="text-xs sm:text-sm text-[#F5F7FF]/60">
                  {profile?.onboarding_completed
                    ? `Matched to ${profile.degree} • ${profile.branch}`
                    : 'Sign in & complete your profile for personalized match scores'}
                </p>
              </div>
            </div>
            <Link
              href="/explore?sort=match"
              className="text-sm font-semibold text-[#18D5E8] hover:text-[#2196FF] inline-flex items-center gap-1 transition-colors"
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
        <section className="stagger-4 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#2196FF]/45 bg-[#2196FF]/20 text-[#9ad0ff]">
                <Flame className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-2xl sm:text-3xl text-[#F5F7FF]">
                  Trending <span className="italic text-[#18D5E8]">Now</span>
                </h2>
                <p className="text-xs sm:text-sm text-[#F5F7FF]/60">
                  Most bookmarked and applied by students this week
                </p>
              </div>
            </div>
            <Link
              href="/explore?sort=trending"
              className="text-sm font-semibold text-[#18D5E8] hover:text-[#2196FF] inline-flex items-center gap-1 transition-colors"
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
