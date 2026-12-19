'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  Link2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { useStore } from '@/lib/store'
import {
  OPPORTUNITY_MODES,
  OPPORTUNITY_TYPES,
  isValidHttpsUrl,
  type LinkStatus,
  type Opportunity,
  type OpportunityMode,
  type OpportunityStatus,
  type OpportunityType,
} from '@/lib/types'

type AdminTab = 'manage' | 'import' | 'links'

interface OppFormState {
  title: string
  type: OpportunityType
  organization: string
  logo: string
  description: string
  mode: OpportunityMode
  location: string
  stipend_or_prize: string
  start_date: string
  deadline: string
  team_size_min: number
  team_size_max: number
  required_skills: string
  eligible_degrees: string
  eligible_branches: string
  eligible_years: string
  min_cgpa: number
  apply_url: string
  source_name: string
  beginner_friendly: boolean
  status: OpportunityStatus
}

function emptyFormState(): OppFormState {
  const in7 = new Date()
  in7.setDate(in7.getDate() + 7)
  const in14 = new Date()
  in14.setDate(in14.getDate() + 14)
  return {
    title: '',
    type: 'Hackathon',
    organization: '',
    logo: '',
    description: '',
    mode: 'remote',
    location: 'Remote',
    stipend_or_prize: '',
    start_date: in14.toISOString().slice(0, 10),
    deadline: in7.toISOString().slice(0, 10),
    team_size_min: 1,
    team_size_max: 4,
    required_skills: 'React|TypeScript',
    eligible_degrees: 'B.Tech|BCA|B.Sc',
    eligible_branches: 'All Branches',
    eligible_years: '1|2|3|4',
    min_cgpa: 0,
    apply_url: 'https://',
    source_name: '',
    beginner_friendly: true,
    status: 'active',
  }
}

function oppToFormState(opp: Opportunity): OppFormState {
  return {
    title: opp.title,
    type: opp.type,
    organization: opp.organization,
    logo: opp.logo ?? '',
    description: opp.description,
    mode: (opp.mode ?? 'remote') as OpportunityMode,
    location: opp.location ?? '',
    stipend_or_prize: opp.stipend_or_prize ?? '',
    start_date: opp.start_date ? opp.start_date.slice(0, 10) : '',
    deadline: opp.deadline ? opp.deadline.slice(0, 10) : '',
    team_size_min: opp.team_size_min ?? 1,
    team_size_max: opp.team_size_max ?? 1,
    required_skills: (opp.required_skills ?? []).join('|'),
    eligible_degrees: (opp.eligible_degrees ?? []).join('|'),
    eligible_branches: (opp.eligible_branches ?? []).join('|'),
    eligible_years: (opp.eligible_years ?? []).join('|'),
    min_cgpa: opp.min_cgpa ?? 0,
    apply_url: opp.apply_url,
    source_name: opp.source_name ?? '',
    beginner_friendly: Boolean(opp.beginner_friendly),
    status: opp.status,
  }
}

function parsePipeList(raw: string): string[] {
  return raw
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean)
}

function parseCsvLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current.trim())
  return result
}

function escapeCsvField(val: unknown): string {
  const s = String(val ?? '')
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

const CSV_HEADERS = [
  'title',
  'type',
  'organization',
  'mode',
  'location',
  'stipend_or_prize',
  'start_date',
  'deadline',
  'team_size_min',
  'team_size_max',
  'required_skills',
  'eligible_degrees',
  'eligible_branches',
  'eligible_years',
  'min_cgpa',
  'apply_url',
  'source_name',
  'beginner_friendly',
  'status',
  'description',
]

interface ParsedCsvRow {
  rowNum: number
  raw: Record<string, string>
  errors: string[]
  payload?: Omit<
    Opportunity,
    'id' | 'posted_by' | 'created_at' | 'trending_score' | 'click_count'
  >
}

export default function AdminPage() {
  const router = useRouter()
  const {
    user,
    isAdmin,
    isLoading,
    opportunities,
    createOpportunity,
    updateOpportunity,
    deleteOpportunity,
    upsertOpportunitiesByApplyUrl,
    refreshOpportunities,
  } = useStore()

  const [activeTab, setActiveTab] = useState<AdminTab>('manage')
  const [search, setSearch] = useState('')

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<OppFormState>(emptyFormState())
  const [formError, setFormError] = useState<string | null>(null)
  const [savingModal, setSavingModal] = useState(false)

  // Bulk import state
  const [csvRows, setCsvRows] = useState<ParsedCsvRow[]>([])
  const [importing, setImporting] = useState(false)
  const [importSummary, setImportSummary] = useState<{
    added: number
    updated: number
    skipped: number
  } | null>(null)

  // Check links state
  const [checkingLinks, setCheckingLinks] = useState(false)

  useEffect(() => {
    if (isLoading) return
    if (!user) {
      router.replace('/login?next=/admin')
    } else if (!isAdmin) {
      router.replace('/')
    }
  }, [isLoading, user, isAdmin, router])

  const filteredOpps = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return opportunities
    return opportunities.filter((o) =>
      `${o.title} ${o.organization} ${o.type} ${o.apply_url} ${o.source_name ?? ''}`
        .toLowerCase()
        .includes(q)
    )
  }, [opportunities, search])

  if (isLoading || !user || !isAdmin) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="h-64 rounded-2xl border border-slate-200 bg-white animate-pulse" />
      </div>
    )
  }

  const openAddModal = () => {
    setEditingId(null)
    setForm(emptyFormState())
    setFormError(null)
    setModalOpen(true)
  }

  const openEditModal = (opp: Opportunity) => {
    setEditingId(opp.id)
    setForm(oppToFormState(opp))
    setFormError(null)
    setModalOpen(true)
  }

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (!form.title.trim() || !form.organization.trim() || !form.description.trim()) {
      setFormError('Title, organization, and description are required.')
      return
    }
    if (!isValidHttpsUrl(form.apply_url)) {
      setFormError('Apply URL must be a valid URL starting with https://')
      return
    }
    if (!form.deadline || !form.start_date) {
      setFormError('Start date and deadline are required.')
      return
    }

    const payload = {
      title: form.title.trim(),
      type: form.type,
      organization: form.organization.trim(),
      logo: form.logo.trim() || form.organization.trim().slice(0, 2).toUpperCase(),
      description: form.description.trim(),
      mode: form.mode,
      location: form.location.trim(),
      stipend_or_prize: form.stipend_or_prize.trim(),
      start_date: new Date(form.start_date).toISOString(),
      deadline: new Date(`${form.deadline}T23:59:00`).toISOString(),
      team_size_min: Number(form.team_size_min) || 1,
      team_size_max: Math.max(Number(form.team_size_min) || 1, Number(form.team_size_max) || 1),
      required_skills: parsePipeList(form.required_skills),
      eligible_degrees: parsePipeList(form.eligible_degrees),
      eligible_branches: parsePipeList(form.eligible_branches),
      eligible_years: parsePipeList(form.eligible_years)
        .map(Number)
        .filter((n) => !Number.isNaN(n)),
      min_cgpa: Number(form.min_cgpa) || 0,
      apply_url: form.apply_url.trim(),
      source_name: form.source_name.trim() || null,
      beginner_friendly: form.beginner_friendly,
      status: form.status,
    }

    setSavingModal(true)
    if (editingId) {
      const ok = await updateOpportunity(editingId, payload)
      if (ok) {
        toast.success('Opportunity updated')
        setModalOpen(false)
      }
    } else {
      const created = await createOpportunity(payload)
      if (created) {
        setModalOpen(false)
      }
    }
    setSavingModal(false)
  }

  const handleDelete = async (opp: Opportunity) => {
    if (!window.confirm(`Delete "${opp.title}"? This cannot be undone.`)) return
    const ok = await deleteOpportunity(opp.id)
    if (ok) toast.success('Opportunity deleted')
  }

  const handleToggleStatus = async (opp: Opportunity) => {
    const nextStatus: OpportunityStatus = opp.status === 'active' ? 'closed' : 'active'
    const ok = await updateOpportunity(opp.id, { status: nextStatus })
    if (ok) toast.success(`Marked as ${nextStatus}`)
  }

  const handleMarkVerifiedToday = async (opp: Opportunity) => {
    const today = new Date().toISOString().slice(0, 10)
    const ok = await updateOpportunity(opp.id, { last_verified: today })
    if (ok) toast.success(`Verified on ${today}`)
  }

  // CSV handlers
  const handleDownloadTemplate = () => {
    const sample = [
      'FOSS Hack 2027',
      'Hackathon',
      'FOSS United',
      'hybrid',
      'Bengaluru / Online',
      '₹5,00,000 prize pool',
      '2027-01-15',
      '2027-01-31',
      '1',
      '4',
      'React|Python|Open Source',
      'B.Tech|BCA|B.Sc|M.Tech',
      'All Branches',
      '1|2|3|4',
      '0',
      'https://fossunited.org/fosshack/2027',
      'FOSS United',
      'true',
      'active',
      'Annual pan-India open source hackathon open to all students.',
    ]
    const csv = [CSV_HEADERS.join(','), sample.map(escapeCsvField).join(',')].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'nexora-opportunities-template.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportCurrent = () => {
    const rows = opportunities.map((o) =>
      [
        o.title,
        o.type,
        o.organization,
        o.mode,
        o.location,
        o.stipend_or_prize,
        o.start_date?.slice(0, 10),
        o.deadline?.slice(0, 10),
        o.team_size_min,
        o.team_size_max,
        (o.required_skills ?? []).join('|'),
        (o.eligible_degrees ?? []).join('|'),
        (o.eligible_branches ?? []).join('|'),
        (o.eligible_years ?? []).join('|'),
        o.min_cgpa,
        o.apply_url,
        o.source_name ?? '',
        Boolean(o.beginner_friendly),
        o.status,
        o.description,
      ]
        .map(escapeCsvField)
        .join(',')
    )
    const csv = [CSV_HEADERS.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `nexora-listings-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImportSummary(null)
    const text = await file.text()
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)

    if (lines.length < 2) {
      toast.error('CSV must include a header row and at least one data row.')
      return
    }

    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase())
    const parsed: ParsedCsvRow[] = lines.slice(1).map((line, idx) => {
      const cells = parseCsvLine(line)
      const raw: Record<string, string> = {}
      headers.forEach((h, i) => {
        raw[h] = cells[i] ?? ''
      })

      const normalizedType = OPPORTUNITY_TYPES.find(
        (t) => t.toLowerCase() === (raw.type || '').trim().toLowerCase()
      )
      const rawMode = (raw.mode || '').trim().toLowerCase()
      const validModes = ['', 'remote', 'onsite', 'hybrid', 'offline']

      const errors: string[] = []
      if (!raw.title) errors.push('Missing title')
      if (!raw.organization) errors.push('Missing organization')
      if (!normalizedType) {
        errors.push('Invalid type (Hackathon|Internship|Competition)')
      }
      if (!validModes.includes(rawMode)) {
        errors.push('Invalid mode (remote|onsite|hybrid|offline or empty)')
      }
      if (!isValidHttpsUrl(raw.apply_url)) {
        errors.push('apply_url must start with https://')
      }
      if (!raw.deadline || Number.isNaN(new Date(raw.deadline).getTime())) {
        errors.push('Invalid deadline date')
      }
      if (!raw.description) errors.push('Missing description')

      if (errors.length > 0) {
        return { rowNum: idx + 2, raw, errors }
      }

      const startIso =
        raw.start_date && !Number.isNaN(new Date(raw.start_date).getTime())
          ? new Date(raw.start_date).toISOString()
          : null

      const payload: ParsedCsvRow['payload'] = {
        title: raw.title,
        type: normalizedType!,
        organization: raw.organization,
        logo: raw.organization.slice(0, 2).toUpperCase(),
        description: raw.description,
        mode: rawMode ? (rawMode as Opportunity['mode']) : null,
        location: raw.location.trim() || null,
        stipend_or_prize: raw.stipend_or_prize || '',
        start_date: startIso,
        deadline: new Date(
          raw.deadline.includes('T') ? raw.deadline : `${raw.deadline}T23:59:00`
        ).toISOString(),
        team_size_min: Number(raw.team_size_min) || 1,
        team_size_max: Number(raw.team_size_max) || 1,
        required_skills: parsePipeList(raw.required_skills || ''),
        eligible_degrees: parsePipeList(raw.eligible_degrees || ''),
        eligible_branches: parsePipeList(raw.eligible_branches || ''),
        eligible_years: parsePipeList(raw.eligible_years || '')
          .map(Number)
          .filter((n) => !Number.isNaN(n)),
        min_cgpa: Number(raw.min_cgpa) || 0,
        apply_url: raw.apply_url.trim(),
        source_name: raw.source_name || null,
        beginner_friendly: (raw.beginner_friendly || '').toLowerCase() === 'true',
        status: raw.status === 'closed' ? 'closed' : 'active',
      }

      return { rowNum: idx + 2, raw, errors: [], payload }
    })

    setCsvRows(parsed)
  }

  const handleConfirmImport = async () => {
    const validPayloads = csvRows
      .filter((r) => r.errors.length === 0 && r.payload)
      .map((r) => r.payload!)
    const invalidCount = csvRows.length - validPayloads.length

    if (validPayloads.length === 0) {
      toast.error('No valid rows to import.')
      return
    }

    setImporting(true)
    const res = await upsertOpportunitiesByApplyUrl(validPayloads)
    setImporting(false)
    const summary = {
      added: res.added,
      updated: res.updated,
      skipped: res.skipped + invalidCount,
    }
    setImportSummary(summary)
    toast.success(
      `Imported: ${summary.added} added, ${summary.updated} updated, ${summary.skipped} skipped`
    )
  }

  // Check links handlers
  const handleRunLinkCheck = async () => {
    setCheckingLinks(true)
    try {
      const activeItems = opportunities
        .filter((o) => o.status === 'active')
        .map((o) => ({ id: o.id, apply_url: o.apply_url }))

      const res = await fetch('/api/admin/check-links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: activeItems }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        toast.error(err.error || 'Link check failed')
        return
      }

      const data = (await res.json()) as {
        results: {
          id: string
          link_status: LinkStatus
          link_checked_at: string
        }[]
      }

      for (const r of data.results) {
        await updateOpportunity(r.id, {
          link_status: r.link_status,
          link_checked_at: r.link_checked_at,
        })
      }
      await refreshOpportunities()
      toast.success(`Checked ${data.results.length} active links`)
    } finally {
      setCheckingLinks(false)
    }
  }

  const handleCloseAllBroken = async () => {
    const broken = opportunities.filter(
      (o) => o.status === 'active' && o.link_status === 'broken'
    )
    if (broken.length === 0) {
      toast.info('No active broken links found')
      return
    }
    for (const opp of broken) {
      await updateOpportunity(opp.id, { status: 'closed' })
    }
    toast.success(`Closed ${broken.length} broken opportunities`)
  }

  const brokenCount = opportunities.filter(
    (o) => o.status === 'active' && o.link_status === 'broken'
  ).length

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 mb-1.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Panel
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Manage Opportunities
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'manage', label: 'Manage' },
              { id: 'import', label: 'Bulk Import' },
              { id: 'links', label: 'Check Links' },
            ] as { id: AdminTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === t.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* MANAGE TAB */}
      {activeTab === 'manage' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, org, URL, source..."
                className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add New
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Opportunity</th>
                  <th className="px-4 py-3">Type / Mode</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3">Verified</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOpps.map((opp) => (
                  <tr key={opp.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{opp.title}</p>
                      <p className="text-xs text-slate-500">
                        {opp.organization}
                        {opp.source_name ? ` • ${opp.source_name}` : ''}
                      </p>
                      <a
                        href={opp.apply_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline mt-0.5"
                      >
                        {opp.apply_url}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <span className="font-medium text-slate-800">{opp.type}</span>
                      <div className="capitalize">{opp.mode}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {new Date(opp.deadline).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {opp.last_verified ? (
                        <span className="text-emerald-700 font-medium">
                          {opp.last_verified}
                        </span>
                      ) : (
                        <span className="text-slate-400">Never</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          opp.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {opp.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleMarkVerifiedToday(opp)}
                          title="Mark verified today"
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                        >
                          Verify
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(opp)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          {opp.status === 'active' ? 'Close' : 'Reopen'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(opp)}
                          title="Edit"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(opp)}
                          title="Delete"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredOpps.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-sm text-slate-500"
                    >
                      No opportunities found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BULK IMPORT TAB */}
      {activeTab === 'import' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Bulk CSV Import
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Use <code>|</code> to separate list values (skills, degrees,
                  branches, years). Upserts on <code>apply_url</code>.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-4 w-4" />
                  Download CSV template
                </button>
                <button
                  type="button"
                  onClick={handleExportCurrent}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-4 w-4" />
                  Export current listings
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-6 hover:border-indigo-400">
              <Upload className="h-6 w-6 text-indigo-600" />
              <span className="mt-2 text-sm font-medium text-slate-700">
                Choose a CSV file to preview
              </span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvUpload}
                className="hidden"
              />
            </label>

            {importSummary && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                Import complete: <strong>{importSummary.added}</strong> added,{' '}
                <strong>{importSummary.updated}</strong> updated,{' '}
                <strong>{importSummary.skipped}</strong> skipped.
              </div>
            )}

            {csvRows.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-800">
                    Preview ({csvRows.filter((r) => r.errors.length === 0).length}/
                    {csvRows.length} valid)
                  </p>
                  <button
                    type="button"
                    disabled={importing}
                    onClick={handleConfirmImport}
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {importing ? 'Importing...' : 'Import Valid Rows'}
                  </button>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Row</th>
                        <th className="px-3 py-2">Title</th>
                        <th className="px-3 py-2">Apply URL</th>
                        <th className="px-3 py-2">Validation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {csvRows.map((row) => (
                        <tr key={row.rowNum}>
                          <td className="px-3 py-2 font-mono">{row.rowNum}</td>
                          <td className="px-3 py-2 font-medium">
                            {row.raw.title || '—'}
                          </td>
                          <td className="px-3 py-2 truncate max-w-xs">
                            {row.raw.apply_url || '—'}
                          </td>
                          <td className="px-3 py-2">
                            {row.errors.length === 0 ? (
                              <span className="text-emerald-700 font-semibold">
                                Valid
                              </span>
                            ) : (
                              <span className="text-rose-600">
                                {row.errors.join('; ')}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CHECK LINKS TAB */}
      {activeTab === 'links' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Active Link Health Check
              </h2>
              <p className="text-xs text-slate-500">
                2xx/3xx = ok • 404/410/network = broken • 403/429 = unsure
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleRunLinkCheck}
                disabled={checkingLinks}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-4 w-4 ${checkingLinks ? 'animate-spin' : ''}`}
                />
                {checkingLinks ? 'Checking...' : 'Check Active Links'}
              </button>
              <button
                type="button"
                onClick={handleCloseAllBroken}
                disabled={brokenCount === 0}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
              >
                Close all broken ({brokenCount})
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Opportunity</th>
                  <th className="px-4 py-3">Apply URL</th>
                  <th className="px-4 py-3">Link Status</th>
                  <th className="px-4 py-3">Last Checked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {opportunities
                  .filter((o) => o.status === 'active')
                  .map((opp) => {
                    const st = opp.link_status ?? 'unchecked'
                    return (
                      <tr key={opp.id}>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {opp.title}
                        </td>
                        <td className="px-4 py-3 text-xs text-indigo-600 max-w-xs truncate">
                          <a
                            href={opp.apply_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 hover:underline"
                          >
                            <Link2 className="h-3.5 w-3.5 shrink-0" />
                            {opp.apply_url}
                          </a>
                        </td>
                        <td className="px-4 py-3">
                          {st === 'ok' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" /> ok
                            </span>
                          )}
                          {st === 'broken' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                              <XCircle className="h-3.5 w-3.5" /> broken
                            </span>
                          )}
                          {st === 'unsure' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                              <AlertTriangle className="h-3.5 w-3.5" /> unsure
                            </span>
                          )}
                          {st === 'unchecked' && (
                            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">
                              unchecked
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {opp.link_checked_at
                            ? new Date(opp.link_checked_at).toLocaleString('en-IN')
                            : '—'}
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD / EDIT MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {editingId ? 'Edit Opportunity' : 'Add New Opportunity'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="mt-4 space-y-4 text-sm">
              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Title *
                  </label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Organization *
                  </label>
                  <input
                    required
                    value={form.organization}
                    onChange={(e) =>
                      setForm({ ...form, organization: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Source Name
                  </label>
                  <input
                    value={form.source_name}
                    onChange={(e) =>
                      setForm({ ...form, source_name: e.target.value })
                    }
                    placeholder="e.g. FOSS United"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Type *
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm({ ...form, type: e.target.value as OpportunityType })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                  >
                    {OPPORTUNITY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Mode *
                  </label>
                  <select
                    value={form.mode}
                    onChange={(e) =>
                      setForm({ ...form, mode: e.target.value as OpportunityMode })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                  >
                    {OPPORTUNITY_MODES.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Location
                  </label>
                  <input
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Stipend / Prize
                  </label>
                  <input
                    value={form.stipend_or_prize}
                    onChange={(e) =>
                      setForm({ ...form, stipend_or_prize: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.start_date}
                    onChange={(e) =>
                      setForm({ ...form, start_date: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Deadline *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.deadline}
                    onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Apply URL (must start with https://) *
                  </label>
                  <input
                    required
                    value={form.apply_url}
                    onChange={(e) =>
                      setForm({ ...form, apply_url: e.target.value })
                    }
                    placeholder="https://..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Description *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Required Skills (| separated)
                  </label>
                  <input
                    value={form.required_skills}
                    onChange={(e) =>
                      setForm({ ...form, required_skills: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Eligible Degrees (| separated)
                  </label>
                  <input
                    value={form.eligible_degrees}
                    onChange={(e) =>
                      setForm({ ...form, eligible_degrees: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Eligible Branches (| separated)
                  </label>
                  <input
                    value={form.eligible_branches}
                    onChange={(e) =>
                      setForm({ ...form, eligible_branches: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Eligible Years (| separated)
                  </label>
                  <input
                    value={form.eligible_years}
                    onChange={(e) =>
                      setForm({ ...form, eligible_years: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.beginner_friendly}
                    onChange={(e) =>
                      setForm({ ...form, beginner_friendly: e.target.checked })
                    }
                    className="rounded border-slate-300"
                  />
                  Beginner friendly
                </label>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingModal}
                    className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {savingModal ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
