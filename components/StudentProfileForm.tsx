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
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Academic & Personal Info */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          Academic Details
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Aarav Sharma"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              College / University *
            </label>
            <input
              type="text"
              required
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              placeholder="e.g. NIT Trichy"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Degree *
            </label>
            <select
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              {DEGREE_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Branch / Major *
            </label>
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              {BRANCH_OPTIONS.filter((b) => b !== 'All Branches').map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Current Year of Study
            </label>
            <select
              value={currentYear}
              onChange={(e) => setCurrentYear(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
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
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Graduation Year
              </label>
              <input
                type="number"
                min={2025}
                max={2032}
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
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
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Skills multi-select */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Skills</h2>
          <span className="text-xs text-slate-500">{skills.length} selected</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {SKILL_SUGGESTIONS.map((skill) => {
            const active = skills.includes(skill)
            return (
              <button
                key={skill}
                type="button"
                onClick={() => toggleItem(skills, setSkills, skill)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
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
                className="inline-flex items-center gap-1 rounded-full border border-indigo-600 bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white"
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
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <button
            type="button"
            onClick={() => addCustomTag(customSkill, setCustomSkill, skills, setSkills)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </div>
      </section>

      {/* Interests */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Interests</h2>
        <div className="flex flex-wrap gap-2">
          {INTEREST_OPTIONS.map((interest) => {
            const active = interests.includes(interest)
            return (
              <button
                key={interest}
                type="button"
                onClick={() => toggleItem(interests, setInterests, interest)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-violet-600 bg-violet-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-violet-300'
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
        <h2 className="text-base font-semibold text-slate-900">Preferences</h2>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Preferred Mode
            </label>
            <div className="flex flex-wrap gap-2">
              {OPPORTUNITY_MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setPreferredMode(m.value)}
                  className={`rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${
                    preferredMode === m.value
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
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
                    className={`rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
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
          <label className="block text-sm font-medium text-slate-700">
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
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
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
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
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
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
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
          className="w-full sm:w-auto rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 transition-all"
        >
          {isSubmitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  )
}
