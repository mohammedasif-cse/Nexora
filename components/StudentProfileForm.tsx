'use client'

import React, { useState } from 'react'
import { Check, Plus, X } from 'lucide-react'
import {
  BRANCH_OPTIONS,
  DEGREE_OPTIONS,
  INTEREST_OPTIONS,
  LOCATION_SUGGESTIONS,
  OPPORTUNITY_MODES,
  OPPORTUNITY_TYPES,
  SKILL_SUGGESTIONS,
  type OpportunityMode,
  type OpportunityType,
  type StudentProfile,
} from '@/lib/types'

interface StudentProfileFormProps {
  initialProfile: StudentProfile | null
  submitLabel: string
  isSubmitting?: boolean
  onSubmit: (values: Partial<StudentProfile>) => Promise<void>
}

export function StudentProfileForm({
  initialProfile,
  submitLabel,
  isSubmitting = false,
  onSubmit,
}: StudentProfileFormProps) {
  const [fullName, setFullName] = useState(initialProfile?.full_name ?? '')
  const [college, setCollege] = useState(initialProfile?.college ?? '')
  const [degree, setDegree] = useState(initialProfile?.degree ?? 'B.Tech')
  const [branch, setBranch] = useState(initialProfile?.branch ?? 'Computer Science')
  const [currentYear, setCurrentYear] = useState<string>(
    initialProfile?.current_year ? String(initialProfile.current_year) : '2'
  )
  const [graduationYear, setGraduationYear] = useState<string>(
    initialProfile?.graduation_year ? String(initialProfile.graduation_year) : '2028'
  )
  const [cgpa, setCgpa] = useState<string>(
    initialProfile?.cgpa !== null && initialProfile?.cgpa !== undefined
      ? String(initialProfile.cgpa)
      : ''
  )
  const [skills, setSkills] = useState<string[]>(initialProfile?.skills ?? [])
  const [customSkill, setCustomSkill] = useState('')
  const [interests, setInterests] = useState<string[]>(initialProfile?.interests ?? [])
  const [preferredMode, setPreferredMode] = useState<OpportunityMode | ''>(
    initialProfile?.preferred_mode ?? 'remote'
  )
  const [preferredLocations, setPreferredLocations] = useState<string[]>(
    initialProfile?.preferred_locations ?? []
  )
  const [customLocation, setCustomLocation] = useState('')
  const [opportunityTypes, setOpportunityTypes] = useState<OpportunityType[]>(
    initialProfile?.opportunity_types ?? ['Hackathon', 'Internship']
  )
  const [error, setError] = useState<string | null>(null)

  const toggleItem = <T extends string>(
    list: T[],
    setList: React.Dispatch<React.SetStateAction<T[]>>,
    item: T
  ) => {
    setList((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    )
  }

  const addCustomTag = (
    value: string,
    setValue: React.Dispatch<React.SetStateAction<string>>,
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    const trimmed = value.trim()
    if (!trimmed) return
    if (!list.some((x) => x.toLowerCase() === trimmed.toLowerCase())) {
      setList([...list, trimmed])
    }
    setValue('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!fullName.trim() || !college.trim() || !degree || !branch) {
      setError('Please fill in your full name, college, degree, and branch.')
      return
    }

    const parsedCgpa = cgpa.trim() ? Number(cgpa) : null
    if (parsedCgpa !== null && (Number.isNaN(parsedCgpa) || parsedCgpa < 0 || parsedCgpa > 10)) {
      setError('CGPA must be between 0 and 10.')
      return
    }

    await onSubmit({
      full_name: fullName.trim(),
      college: college.trim(),
      degree,
      branch,
      current_year: currentYear ? Number(currentYear) : null,
      graduation_year: graduationYear ? Number(graduationYear) : null,
      cgpa: parsedCgpa,
      skills,
      interests,
      preferred_mode: preferredMode,
      preferred_locations: preferredLocations,
      opportunity_types: opportunityTypes,
      onboarding_completed: true,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error && (
        <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Academic & Personal Info */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl text-[#F5F7FF]">
          Academic <span className="italic text-[#18D5E8]">Details</span>
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-[#F5F7FF]/80 mb-1.5">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Aarav Sharma"
              className="nexora-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#F5F7FF]/80 mb-1.5">
              College / University *
            </label>
            <input
              type="text"
              required
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              placeholder="e.g. NIT Trichy"
              className="nexora-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#F5F7FF]/80 mb-1.5">
              Degree *
            </label>
            <select
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              className="nexora-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            >
              {DEGREE_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#F5F7FF]/80 mb-1.5">
              Branch / Major *
            </label>
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="nexora-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            >
              {BRANCH_OPTIONS.filter((b) => b !== 'All Branches').map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#F5F7FF]/80 mb-1.5">
              Current Year of Study
            </label>
            <select
              value={currentYear}
              onChange={(e) => setCurrentYear(e.target.value)}
              className="nexora-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            >
              {[1, 2, 3, 4, 5].map((y) => (
                <option key={y} value={y}>
                  Year {y}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#F5F7FF]/80 mb-1.5">
                Graduation Year
              </label>
              <input
                type="number"
                min={2025}
                max={2032}
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                className="nexora-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#F5F7FF]/80 mb-1.5">
                CGPA (0–10)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                max={10}
                value={cgpa}
                onChange={(e) => setCgpa(e.target.value)}
                placeholder="8.4"
                className="nexora-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Skills multi-select */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl text-[#F5F7FF]">Skills</h2>
          <span className="text-xs text-[#18D5E8] font-medium">{skills.length} selected</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {SKILL_SUGGESTIONS.map((skill) => {
            const active = skills.includes(skill)
            return (
              <button
                key={skill}
                type="button"
                onClick={() => toggleItem(skills, setSkills, skill)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? 'border-[#2196FF]/60 bg-gradient-to-r from-[#7022FC] to-[#2196FF] text-[#F5F7FF] shadow-[0_0_14px_rgba(112,34,252,0.45)]'
                    : 'border-white/15 bg-white/[0.04] text-[#F5F7FF]/75 hover:border-[#18D5E8]/45 hover:text-[#F5F7FF]'
                }`}
              >
                {active && <Check className="h-3 w-3" />}
                {skill}
              </button>
            )
          })}
          {skills
            .filter((s) => !SKILL_SUGGESTIONS.includes(s))
            .map((skill) => (
              <button
                key={skill}
                type="button"
                onClick={() => toggleItem(skills, setSkills, skill)}
                className="inline-flex items-center gap-1 rounded-full border border-[#2196FF]/60 bg-gradient-to-r from-[#7022FC] to-[#2196FF] px-3.5 py-1.5 text-xs font-medium text-[#F5F7FF]"
              >
                {skill}
                <X className="h-3 w-3" />
              </button>
            ))}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={customSkill}
            onChange={(e) => setCustomSkill(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addCustomTag(customSkill, setCustomSkill, skills, setSkills)
              }
            }}
            placeholder="Add another skill (e.g. GraphQL)"
            className="nexora-input flex-1 rounded-xl px-3.5 py-2 text-sm"
          />
          <button
            type="button"
            onClick={() => addCustomTag(customSkill, setCustomSkill, skills, setSkills)}
            className="btn-glass inline-flex items-center gap-1 px-4 py-2 text-sm font-medium"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </div>
      </section>

      {/* Interests */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl text-[#F5F7FF]">Interests</h2>
        <div className="flex flex-wrap gap-2">
          {INTEREST_OPTIONS.map((interest) => {
            const active = interests.includes(interest)
            return (
              <button
                key={interest}
                type="button"
                onClick={() => toggleItem(interests, setInterests, interest)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? 'border-[#18D5E8]/60 bg-[#18D5E8]/20 text-[#18D5E8] shadow-[0_0_12px_rgba(24,213,232,0.3)]'
                    : 'border-white/15 bg-white/[0.04] text-[#F5F7FF]/75 hover:border-[#18D5E8]/45 hover:text-[#F5F7FF]'
                }`}
              >
                {active && <Check className="h-3 w-3" />}
                {interest}
              </button>
            )
          })}
        </div>
      </section>

      {/* Preferences */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl text-[#F5F7FF]">Preferences</h2>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-[#F5F7FF]/80 mb-2">
              Preferred Mode
            </label>
            <div className="flex flex-wrap gap-2">
              {OPPORTUNITY_MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setPreferredMode(m.value)}
                  className={`rounded-full border px-4 py-2 text-sm font-medium transition-all ${
                    preferredMode === m.value
                      ? 'border-[#2196FF]/60 bg-gradient-to-r from-[#7022FC] to-[#2196FF] text-[#F5F7FF]'
                      : 'border-white/15 bg-white/[0.04] text-[#F5F7FF]/75 hover:bg-white/[0.08]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#F5F7FF]/80 mb-2">
              Opportunity Types of Interest
            </label>
            <div className="flex flex-wrap gap-2">
              {OPPORTUNITY_TYPES.map((t) => {
                const active = opportunityTypes.includes(t)
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() =>
                      toggleItem(opportunityTypes, setOpportunityTypes, t)
                    }
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition-all ${
                      active
                        ? 'border-[#2196FF]/60 bg-gradient-to-r from-[#7022FC] to-[#2196FF] text-[#F5F7FF]'
                        : 'border-white/15 bg-white/[0.04] text-[#F5F7FF]/75 hover:bg-white/[0.08]'
                    }`}
                  >
                    {t}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Preferred Locations */}
        <div className="space-y-2.5">
          <label className="block text-sm font-medium text-[#F5F7FF]/80">
            Preferred Locations
          </label>
          <div className="flex flex-wrap gap-2">
            {LOCATION_SUGGESTIONS.map((loc) => {
              const active = preferredLocations.includes(loc)
              return (
                <button
                  key={loc}
                  type="button"
                  onClick={() =>
                    toggleItem(preferredLocations, setPreferredLocations, loc)
                  }
                  className={`inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? 'border-[#2196FF]/60 bg-gradient-to-r from-[#7022FC] to-[#2196FF] text-[#F5F7FF]'
                      : 'border-white/15 bg-white/[0.04] text-[#F5F7FF]/75 hover:border-[#18D5E8]/45'
                  }`}
                >
                  {active && <Check className="h-3 w-3" />}
                  {loc}
                </button>
              )
            })}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={customLocation}
              onChange={(e) => setCustomLocation(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addCustomTag(
                    customLocation,
                    setCustomLocation,
                    preferredLocations,
                    setPreferredLocations
                  )
                }
              }}
              placeholder="Add custom city (e.g. Kolkata)"
              className="nexora-input flex-1 rounded-xl px-3.5 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() =>
                addCustomTag(
                  customLocation,
                  setCustomLocation,
                  preferredLocations,
                  setPreferredLocations
                )
              }
              className="btn-glass inline-flex items-center gap-1 px-4 py-2 text-sm font-medium"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
        </div>
      </section>

      <div className="pt-2 flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-gradient w-full sm:w-auto px-7 py-3 text-sm font-semibold disabled:opacity-60"
        >
          {isSubmitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  )
}
