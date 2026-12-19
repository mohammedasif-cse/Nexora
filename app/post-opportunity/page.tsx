'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, PlusCircle, Sparkles } from 'lucide-react'
import { useStore } from '@/lib/store'
import {
  BRANCH_OPTIONS,
  DEGREE_OPTIONS,
  OPPORTUNITY_MODES,
  OPPORTUNITY_TYPES,
  isValidHttpsUrl,
  type Opportunity,
} from '@/lib/types'
import { OpportunityCard } from '@/components/OpportunityCard'

const opportunitySchema = z
  .object({
    title: z.string().min(4, 'Title must be at least 4 characters'),
    type: z.enum(['Hackathon', 'Internship', 'Competition']),
    organization: z.string().min(2, 'Organization name is required'),
    logo: z.string().max(4, 'Use a 2–4 character monogram').optional(),
    description: z
      .string()
      .min(20, 'Description must be at least 20 characters'),
    mode: z.enum(['remote', 'onsite', 'hybrid']),
    location: z.string().min(2, 'Location is required'),
    stipend_or_prize: z.string().min(1, 'Enter stipend, prize, or "Unpaid"'),
    start_date: z.string().min(1, 'Start date is required'),
    deadline: z.string().min(1, 'Application deadline is required'),
    team_size_min: z.coerce.number().int().min(1).max(20),
    team_size_max: z.coerce.number().int().min(1).max(20),
    required_skills_text: z.string().min(1, 'Add at least one required skill'),
    eligible_degrees: z.array(z.string()).min(1, 'Select at least one degree'),
    eligible_branches: z.array(z.string()).min(1, 'Select at least one branch'),
    eligible_years: z.array(z.coerce.number()).min(1, 'Select at least one year'),
    min_cgpa: z.coerce.number().min(0).max(10),
    apply_url: z
      .string()
      .refine(
        (val) => isValidHttpsUrl(val),
        'Apply URL must be a valid link starting with https://'
      ),
    status: z.enum(['active', 'closed']),
  })
  .refine((data) => data.team_size_max >= data.team_size_min, {
    message: 'Max team size must be >= min team size',
    path: ['team_size_max'],
  })

type FormValues = z.infer<typeof opportunitySchema>

function defaultDateInput(daysFromNow: number): string {
  const d = new Date()
  d.setDate(d.getDate() + daysFromNow)
  return d.toISOString().slice(0, 10)
}

export default function PostOpportunityPage() {
  const router = useRouter()
  const { user, profile, isLoading, createOpportunity } = useStore()
  const [showPreview, setShowPreview] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isLoading) return
    if (!user) {
      router.replace('/login?next=/post-opportunity')
    } else if (!profile) {
      router.replace('/onboarding?next=/post-opportunity')
    }
  }, [isLoading, user, profile, router])

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(opportunitySchema),
    defaultValues: {
      title: '',
      type: 'Hackathon',
      organization: '',
      logo: '',
      description: '',
      mode: 'remote',
      location: 'Remote (India)',
      stipend_or_prize: '',
      start_date: defaultDateInput(14),
      deadline: defaultDateInput(5),
      team_size_min: 1,
      team_size_max: 4,
      required_skills_text: 'React, TypeScript',
      eligible_degrees: ['B.Tech', 'BCA', 'B.Sc'],
      eligible_branches: ['All Branches'],
      eligible_years: [1, 2, 3, 4],
      min_cgpa: 0,
      apply_url: 'https://',
      status: 'active',
    },
  })

  const values = watch()

  const toggleArrayField = (
    field: 'eligible_degrees' | 'eligible_branches',
    item: string
  ) => {
    const current = values[field] || []
    const next = current.includes(item)
      ? current.filter((x) => x !== item)
      : [...current, item]
    setValue(field, next, { shouldValidate: true })
  }

  const toggleYearField = (year: number) => {
    const current = values.eligible_years || []
    const next = current.includes(year)
      ? current.filter((y) => y !== year)
      : [...current, year]
    setValue('eligible_years', next, { shouldValidate: true })
  }

  const parsedSkills = (values.required_skills_text || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  const previewOpportunity: Opportunity = {
    id: 'preview-opp',
    title: values.title || 'Untitled Opportunity',
    type: values.type,
    organization: values.organization || 'Your Organization',
    logo:
      values.logo?.trim() ||
      (values.organization ? values.organization.slice(0, 2).toUpperCase() : 'NX'),
    description:
      values.description ||
      'Opportunity description will appear here once you fill out the form.',
    mode: values.mode,
    location: values.location || 'Remote',
    stipend_or_prize: values.stipend_or_prize || 'TBD',
    start_date: new Date(values.start_date || Date.now()).toISOString(),
    deadline: new Date(values.deadline || Date.now()).toISOString(),
    team_size_min: Number(values.team_size_min) || 1,
    team_size_max: Number(values.team_size_max) || 1,
    required_skills: parsedSkills,
    eligible_degrees: values.eligible_degrees || [],
    eligible_branches: values.eligible_branches || [],
    eligible_years: values.eligible_years || [],
    min_cgpa: Number(values.min_cgpa) || 0,
    apply_url: values.apply_url || 'https://example.com',
    posted_by: 'preview',
    status: values.status,
    created_at: new Date().toISOString(),
  }

  const onSubmit = async (data: FormValues) => {
    setSubmitting(true)
    const created = await createOpportunity({
      title: data.title.trim(),
      type: data.type,
      organization: data.organization.trim(),
      logo:
        data.logo?.trim() ||
        data.organization.trim().slice(0, 2).toUpperCase(),
      description: data.description.trim(),
      mode: data.mode,
      location: data.location.trim(),
      stipend_or_prize: data.stipend_or_prize.trim(),
      start_date: new Date(data.start_date).toISOString(),
      deadline: new Date(`${data.deadline}T23:59:00`).toISOString(),
      team_size_min: data.team_size_min,
      team_size_max: data.team_size_max,
      required_skills: data.required_skills_text
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      eligible_degrees: data.eligible_degrees,
      eligible_branches: data.eligible_branches,
      eligible_years: data.eligible_years,
      min_cgpa: data.min_cgpa,
      apply_url: data.apply_url.trim(),
      status: data.status,
    })
    setSubmitting(false)
    if (created) {
      router.push(`/opportunities/${created.id}`)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 mb-2">
            <Sparkles className="h-3.5 w-3.5" />
            Organizer Portal
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Post an Opportunity
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Publish hackathons, internships, or competitions with clear
            eligibility criteria.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowPreview((v) => !v)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          {showPreview ? (
            <>
              <EyeOff className="h-4 w-4" /> Hide Preview
            </>
          ) : (
            <>
              <Eye className="h-4 w-4" /> Live Preview
            </>
          )}
        </button>
      </div>

      <div className={`grid grid-cols-1 gap-8 ${showPreview ? 'lg:grid-cols-12' : ''}`}>
        <form
          onSubmit={handleSubmit(onSubmit)}
          className={`${
            showPreview ? 'lg:col-span-7' : ''
          } rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6`}
        >
          {/* Basic details */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Title *
              </label>
              <input
                {...register('title')}
                placeholder="e.g. Summer Product Engineering Intern"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
              {errors.title && (
                <p className="mt-1 text-xs text-rose-600">{errors.title.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Type *
              </label>
              <select
                {...register('type')}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {OPPORTUNITY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Status *
              </label>
              <select
                {...register('status')}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="active">Active</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Organization *
              </label>
              <input
                {...register('organization')}
                placeholder="e.g. Razorpay"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.organization && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.organization.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Logo Monogram (2–4 chars)
              </label>
              <input
                {...register('logo')}
                maxLength={4}
                placeholder="e.g. RZ"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm uppercase focus:border-indigo-500 focus:outline-none"
              />
              {errors.logo && (
                <p className="mt-1 text-xs text-rose-600">{errors.logo.message}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Description *
              </label>
              <textarea
                {...register('description')}
                rows={4}
                placeholder="Describe the role, problem statement, perks, and selection process..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
              {errors.description && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.description.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Mode *
              </label>
              <select
                {...register('mode')}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {OPPORTUNITY_MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Location *
              </label>
              <input
                {...register('location')}
                placeholder="e.g. Bengaluru or Remote"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.location && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.location.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Stipend / Prize *
              </label>
              <input
                {...register('stipend_or_prize')}
                placeholder="e.g. ₹45,000 / month or ₹3,00,000 Pool"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.stipend_or_prize && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.stipend_or_prize.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                External Apply URL *
              </label>
              <input
                {...register('apply_url')}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.apply_url && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.apply_url.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Start Date *
              </label>
              <input
                type="date"
                {...register('start_date')}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.start_date && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.start_date.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Application Deadline *
              </label>
              <input
                type="date"
                {...register('deadline')}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.deadline && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.deadline.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Team Min
                </label>
                <input
                  type="number"
                  min={1}
                  {...register('team_size_min')}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Team Max
                </label>
                <input
                  type="number"
                  min={1}
                  {...register('team_size_max')}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
                {errors.team_size_max && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.team_size_max.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Minimum CGPA (0 for none)
              </label>
              <input
                type="number"
                step="0.1"
                min={0}
                max={10}
                {...register('min_cgpa')}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Required Skills (comma-separated) *
              </label>
              <input
                {...register('required_skills_text')}
                placeholder="React, TypeScript, Python"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
              {errors.required_skills_text && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.required_skills_text.message}
                </p>
              )}
            </div>
          </div>

          {/* Eligibility Checklists */}
          <div className="space-y-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Eligible Degrees *
              </label>
              <div className="flex flex-wrap gap-2">
                {DEGREE_OPTIONS.map((deg) => {
                  const active = (values.eligible_degrees || []).includes(deg)
                  return (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => toggleArrayField('eligible_degrees', deg)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        active
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      {deg}
                    </button>
                  )
                })}
              </div>
              {errors.eligible_degrees && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.eligible_degrees.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Eligible Branches *
              </label>
              <div className="flex flex-wrap gap-2">
                {BRANCH_OPTIONS.map((branch) => {
                  const active = (values.eligible_branches || []).includes(branch)
                  return (
                    <button
                      key={branch}
                      type="button"
                      onClick={() => toggleArrayField('eligible_branches', branch)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        active
                          ? 'border-violet-600 bg-violet-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      {branch}
                    </button>
                  )
                })}
              </div>
              {errors.eligible_branches && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.eligible_branches.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Eligible Years of Study *
              </label>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5].map((yr) => {
                  const active = (values.eligible_years || []).includes(yr)
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => toggleYearField(yr)}
                      className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      Year {yr}
                    </button>
                  )
                })}
              </div>
              {errors.eligible_years && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.eligible_years.message}
                </p>
              )}
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60"
            >
              <PlusCircle className="h-4 w-4" />
              {submitting ? 'Publishing...' : 'Publish Opportunity'}
            </button>
          </div>
        </form>

        {/* Live Preview */}
        {showPreview && (
          <div className="lg:col-span-5 space-y-4">
            <div className="sticky top-24 space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                Card Preview
              </h2>
              <OpportunityCard
                opportunity={previewOpportunity}
                showMatchBadge={false}
                previewMode
              />

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2 text-xs text-slate-600">
                <p className="font-semibold text-slate-900 text-sm">
                  Eligibility Summary
                </p>
                <p>
                  <strong>Degrees:</strong>{' '}
                  {previewOpportunity.eligible_degrees.join(', ') || 'None'}
                </p>
                <p>
                  <strong>Branches:</strong>{' '}
                  {previewOpportunity.eligible_branches.join(', ') || 'None'}
                </p>
                <p>
                  <strong>Years:</strong>{' '}
                  {previewOpportunity.eligible_years.map((y) => `Y${y}`).join(', ') ||
                    'None'}
                </p>
                <p>
                  <strong>Min CGPA:</strong>{' '}
                  {previewOpportunity.min_cgpa > 0
                    ? previewOpportunity.min_cgpa
                    : 'No minimum'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
