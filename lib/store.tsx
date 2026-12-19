'use client'

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { createClient, isSupabaseConfigured } from './supabase/client'
import { SEED_OPPORTUNITIES } from './seed-data'
import type {
  Application,
  ApplicationStatus,
  Bookmark,
  Opportunity,
  StudentProfile,
} from './types'

interface StoreContextValue {
  isLoading: boolean
  isDemoMode: boolean
  isAdmin: boolean
  user: { id: string; email: string } | null
  profile: StudentProfile | null
  opportunities: Opportunity[]
  bookmarks: Bookmark[]
  applications: Application[]
  bookmarkedIds: Set<string>
  getApplicationForOpportunity: (opportunityId: string) => Application | undefined
  signInDemo: (email: string, isNewUser?: boolean) => void
  signOut: () => Promise<void>
  saveProfile: (updates: Partial<StudentProfile>) => Promise<boolean>
  toggleBookmark: (opportunityId: string) => Promise<void>
  markAsApplied: (opportunityId: string) => Promise<boolean>
  upsertApplicationStatus: (
    opportunityId: string,
    status: ApplicationStatus
  ) => Promise<boolean>
  createOpportunity: (
    input: Omit<Opportunity, 'id' | 'posted_by' | 'created_at' | 'trending_score' | 'click_count'>
  ) => Promise<Opportunity | null>
  updateOpportunity: (id: string, updates: Partial<Opportunity>) => Promise<boolean>
  deleteOpportunity: (id: string) => Promise<boolean>
  upsertOpportunitiesByApplyUrl: (
    items: Omit<Opportunity, 'id' | 'posted_by' | 'created_at' | 'trending_score' | 'click_count'>[]
  ) => Promise<{ added: number; updated: number; skipped: number }>
  refreshOpportunities: () => Promise<void>
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined)

const STORAGE_KEYS = {
  USER: 'nexora_demo_user',
  PROFILE: 'nexora_demo_profile',
  OPPORTUNITIES: 'nexora_demo_opportunities',
  BOOKMARKS: 'nexora_demo_bookmarks',
  APPLICATIONS: 'nexora_demo_applications',
}

function createEmptyProfile(id: string, email: string): StudentProfile {
  return {
    id,
    email,
    full_name: '',
    college: '',
    degree: '',
    branch: '',
    current_year: null,
    graduation_year: null,
    cgpa: null,
    skills: [],
    interests: [],
    preferred_mode: '',
    preferred_locations: [],
    opportunity_types: [],
    onboarding_completed: false,
  }
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const supabaseEnabled = isSupabaseConfigured()
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<{ id: string; email: string } | null>(null)
  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [opportunities, setOpportunities] = useState<Opportunity[]>(
    supabaseEnabled ? [] : SEED_OPPORTUNITIES
  )
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [applications, setApplications] = useState<Application[]>([])

  const loadUserData = useCallback(
    async (authUser: { id: string; email?: string } | null) => {
      if (!supabaseEnabled) return
      const supabase = createClient()

      if (!authUser) {
        setUser(null)
        setProfile(null)
        setBookmarks([])
        setApplications([])
        return
      }

      setUser({ id: authUser.id, email: authUser.email ?? '' })

      const [{ data: prof }, { data: bms }, { data: apps }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle(),
        supabase.from('bookmarks').select('*').eq('user_id', authUser.id),
        supabase.from('applications').select('*').eq('user_id', authUser.id),
      ])

      setProfile((prof as StudentProfile | null) ?? null)
      setBookmarks((bms as Bookmark[] | null) ?? [])
      setApplications((apps as Application[] | null) ?? [])
    },
    [supabaseEnabled]
  )

  useEffect(() => {
    let active = true

    if (!supabaseEnabled) {
      const storedUser = safeParse<{ id: string; email: string } | null>(
        localStorage.getItem(STORAGE_KEYS.USER),
        null
      )
      const storedOpps = safeParse<Opportunity[]>(
        localStorage.getItem(STORAGE_KEYS.OPPORTUNITIES),
        SEED_OPPORTUNITIES
      )
      const storedProfile = safeParse<StudentProfile | null>(
        localStorage.getItem(STORAGE_KEYS.PROFILE),
        null
      )
      const storedBookmarks = safeParse<Bookmark[]>(
        localStorage.getItem(STORAGE_KEYS.BOOKMARKS),
        []
      )
      const storedApps = safeParse<Application[]>(
        localStorage.getItem(STORAGE_KEYS.APPLICATIONS),
        []
      )

      setOpportunities(storedOpps.length > 0 ? storedOpps : SEED_OPPORTUNITIES)
      setUser(storedUser)
      setProfile(storedProfile)
      setBookmarks(storedBookmarks)
      setApplications(storedApps)
      setIsLoading(false)
      return
    }

    const supabase = createClient()

    async function init() {
      try {
        const [{ data: oppRows }, { data: authData }] = await Promise.all([
          supabase
            .from('opportunities')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase.auth.getUser(),
        ])

        if (!active) return
        setOpportunities((oppRows as Opportunity[] | null) ?? [])
        await loadUserData(authData.user ?? null)
      } catch (err) {
        console.error('Failed to initialize Supabase store:', err)
      } finally {
        if (active) setIsLoading(false)
      }
    }

    init()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return
      await loadUserData(session?.user ?? null)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [loadUserData, supabaseEnabled])

  const bookmarkedIds = useMemo(
    () => new Set(bookmarks.map((b) => b.opportunity_id)),
    [bookmarks]
  )

  const getApplicationForOpportunity = useCallback(
    (opportunityId: string) =>
      applications.find((a) => a.opportunity_id === opportunityId),
    [applications]
  )

  const signInDemo = useCallback(
    (email: string, isNewUser = false) => {
      if (supabaseEnabled) return
      const cleanEmail = email.trim().toLowerCase() || 'student@college.edu'
      const demoUser = { id: 'demo-student-1', email: cleanEmail }
      setUser(demoUser)
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(demoUser))

      const existing = safeParse<StudentProfile | null>(
        localStorage.getItem(STORAGE_KEYS.PROFILE),
        null
      )

      if (isNewUser || !existing || existing.email !== cleanEmail) {
        setProfile(null)
        localStorage.removeItem(STORAGE_KEYS.PROFILE)
      } else {
        setProfile(existing)
      }
    },
    [supabaseEnabled]
  )

  const signOut = useCallback(async () => {
    if (supabaseEnabled) {
      const supabase = createClient()
      await supabase.auth.signOut()
    } else {
      localStorage.removeItem(STORAGE_KEYS.USER)
    }
    setUser(null)
    setProfile(null)
    setBookmarks([])
    setApplications([])
    toast.success('Signed out')
  }, [supabaseEnabled])

  const saveProfile = useCallback(
    async (updates: Partial<StudentProfile>): Promise<boolean> => {
      if (!user) {
        toast.error('Please sign in first')
        return false
      }

      const nextProfile: StudentProfile = {
        ...(profile ?? createEmptyProfile(user.id, user.email)),
        ...updates,
        id: user.id,
        email: user.email,
        onboarding_completed: true,
        updated_at: new Date().toISOString(),
      }

      if (supabaseEnabled) {
        const supabase = createClient()
        const { data, error } = await supabase
          .from('profiles')
          .upsert(nextProfile, { onConflict: 'id' })
          .select()
          .single()
        if (error) {
          toast.error('Could not save profile: ' + error.message)
          return false
        }
        setProfile(data as StudentProfile)
        return true
      }

      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(nextProfile))
      setProfile(nextProfile)
      return true
    },
    [profile, supabaseEnabled, user]
  )

  const toggleBookmark = useCallback(
    async (opportunityId: string) => {
      if (!user) {
        toast.error('Sign in to bookmark opportunities')
        return
      }

      const exists = bookmarks.some((b) => b.opportunity_id === opportunityId)
      if (exists) {
        const next = bookmarks.filter((b) => b.opportunity_id !== opportunityId)
        setBookmarks(next)
        if (supabaseEnabled) {
          const supabase = createClient()
          const { error } = await supabase
            .from('bookmarks')
            .delete()
            .eq('user_id', user.id)
            .eq('opportunity_id', opportunityId)
          if (error) {
            setBookmarks(bookmarks)
            toast.error('Could not remove bookmark')
            return
          }
        } else {
          localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(next))
        }
        toast.success('Removed from saved opportunities')
      } else {
        const newBookmark: Bookmark = {
          user_id: user.id,
          opportunity_id: opportunityId,
          created_at: new Date().toISOString(),
        }
        const next = [newBookmark, ...bookmarks]
        setBookmarks(next)
        if (supabaseEnabled) {
          const supabase = createClient()
          const { data, error } = await supabase
            .from('bookmarks')
            .upsert(
              { user_id: user.id, opportunity_id: opportunityId },
              { onConflict: 'user_id,opportunity_id' }
            )
            .select()
            .single()
          if (error) {
            setBookmarks(bookmarks)
            toast.error('Could not save bookmark')
            return
          }
          if (data) {
            setBookmarks((prev) => [
              data as Bookmark,
              ...prev.filter((b) => b.opportunity_id !== opportunityId),
            ])
          }
        } else {
          localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(next))
        }
        toast.success('Saved to your dashboard')
      }
    },
    [bookmarks, supabaseEnabled, user]
  )

  const upsertApplicationStatus = useCallback(
    async (
      opportunityId: string,
      status: ApplicationStatus
    ): Promise<boolean> => {
      if (!user) {
        toast.error('Sign in to track applications')
        return false
      }

      const now = new Date().toISOString()
      const existing = applications.find((a) => a.opportunity_id === opportunityId)
      const upserted: Application = {
        user_id: user.id,
        opportunity_id: opportunityId,
        status,
        applied_date: existing?.applied_date ?? now,
        updated_at: now,
      }

      const next = existing
        ? applications.map((a) =>
            a.opportunity_id === opportunityId ? upserted : a
          )
        : [upserted, ...applications]
      setApplications(next)

      if (supabaseEnabled) {
        const supabase = createClient()
        const { data, error } = await supabase
          .from('applications')
          .upsert(upserted, { onConflict: 'user_id,opportunity_id' })
          .select()
          .single()
        if (error) {
          setApplications(applications)
          toast.error('Could not update application: ' + error.message)
          return false
        }
        if (data) {
          setApplications((prev) => [
            data as Application,
            ...prev.filter((a) => a.opportunity_id !== opportunityId),
          ])
        }
      } else {
        localStorage.setItem(STORAGE_KEYS.APPLICATIONS, JSON.stringify(next))
      }

      toast.success(
        existing ? `Application moved to ${status}` : `Tracked as ${status}`
      )
      return true
    },
    [applications, supabaseEnabled, user]
  )

  const markAsApplied = useCallback(
    async (opportunityId: string): Promise<boolean> => {
      const ok = await upsertApplicationStatus(opportunityId, 'Applied')
      if (!ok) return false

      setOpportunities((prev) =>
        prev.map((o) =>
          o.id === opportunityId
            ? { ...o, click_count: (o.click_count ?? 0) + 1 }
            : o
        )
      )

      if (supabaseEnabled) {
        const supabase = createClient()
        await supabase.rpc('increment_click', { opp_id: opportunityId })
      }
      return true
    },
    [supabaseEnabled, upsertApplicationStatus]
  )

  const createOpportunity = useCallback(
    async (
      input: Omit<
        Opportunity,
        'id' | 'posted_by' | 'created_at' | 'trending_score' | 'click_count'
      >
    ): Promise<Opportunity | null> => {
      if (supabaseEnabled) {
        if (!user) {
          toast.error('Please sign in to post an opportunity')
          return null
        }
        const supabase = createClient()
        const { data, error } = await supabase
          .from('opportunities')
          .insert({
            ...input,
            posted_by: user.id,
          })
          .select()
          .single()
        if (error) {
          toast.error('Failed to publish opportunity: ' + error.message)
          return null
        }
        const row = data as Opportunity
        setOpportunities((prev) => [row, ...prev])
        toast.success('Opportunity published!')
        return row
      }

      const created: Opportunity = {
        ...input,
        id: `opp-${Date.now()}`,
        posted_by: user?.id ?? 'organizer-demo',
        click_count: 0,
        trending_score: 75,
        created_at: new Date().toISOString(),
      }
      const next = [created, ...opportunities]
      setOpportunities(next)
      localStorage.setItem(STORAGE_KEYS.OPPORTUNITIES, JSON.stringify(next))
      toast.success('Opportunity published!')
      return created
    },
    [opportunities, supabaseEnabled, user]
  )

  const refreshOpportunities = useCallback(async () => {
    if (!supabaseEnabled) return
    const supabase = createClient()
    const { data } = await supabase
      .from('opportunities')
      .select('*')
      .order('created_at', { ascending: false })
    if (data) setOpportunities(data as Opportunity[])
  }, [supabaseEnabled])

  const updateOpportunity = useCallback(
    async (id: string, updates: Partial<Opportunity>): Promise<boolean> => {
      if (supabaseEnabled) {
        const supabase = createClient()
        const { data, error } = await supabase
          .from('opportunities')
          .update(updates)
          .eq('id', id)
          .select()
          .single()
        if (error) {
          toast.error('Update failed: ' + error.message)
          return false
        }
        setOpportunities((prev) =>
          prev.map((o) => (o.id === id ? (data as Opportunity) : o))
        )
        return true
      }

      const next = opportunities.map((o) => (o.id === id ? { ...o, ...updates } : o))
      setOpportunities(next)
      localStorage.setItem(STORAGE_KEYS.OPPORTUNITIES, JSON.stringify(next))
      return true
    },
    [opportunities, supabaseEnabled]
  )

  const deleteOpportunity = useCallback(
    async (id: string): Promise<boolean> => {
      if (supabaseEnabled) {
        const supabase = createClient()
        const { error } = await supabase.from('opportunities').delete().eq('id', id)
        if (error) {
          toast.error('Delete failed: ' + error.message)
          return false
        }
      } else {
        const next = opportunities.filter((o) => o.id !== id)
        localStorage.setItem(STORAGE_KEYS.OPPORTUNITIES, JSON.stringify(next))
      }
      setOpportunities((prev) => prev.filter((o) => o.id !== id))
      return true
    },
    [opportunities, supabaseEnabled]
  )

  const upsertOpportunitiesByApplyUrl = useCallback(
    async (
      items: Omit<
        Opportunity,
        'id' | 'posted_by' | 'created_at' | 'trending_score' | 'click_count'
      >[]
    ): Promise<{ added: number; updated: number; skipped: number }> => {
      let added = 0
      let updated = 0
      let skipped = 0

      if (supabaseEnabled) {
        const supabase = createClient()
        const existingUrls = new Set(opportunities.map((o) => o.apply_url))
        const rows = items.map((item) => ({
          ...item,
          posted_by: user?.id ?? null,
        }))

        const { data, error } = await supabase
          .from('opportunities')
          .upsert(rows, { onConflict: 'apply_url' })
          .select()

        if (error) {
          toast.error('Bulk import failed: ' + error.message)
          return { added: 0, updated: 0, skipped: items.length }
        }

        for (const r of items) {
          if (existingUrls.has(r.apply_url)) updated += 1
          else added += 1
        }
        if (data) {
          await refreshOpportunities()
        }
        return { added, updated, skipped }
      }

      const map = new Map(opportunities.map((o) => [o.apply_url, o]))
      for (const item of items) {
        const existing = map.get(item.apply_url)
        if (existing) {
          map.set(item.apply_url, { ...existing, ...item })
          updated += 1
        } else {
          map.set(item.apply_url, {
            ...item,
            id: `opp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            posted_by: user?.id ?? 'admin-demo',
            click_count: 0,
            trending_score: 70,
            created_at: new Date().toISOString(),
          })
          added += 1
        }
      }
      const next = Array.from(map.values())
      setOpportunities(next)
      localStorage.setItem(STORAGE_KEYS.OPPORTUNITIES, JSON.stringify(next))
      return { added, updated, skipped }
    },
    [opportunities, refreshOpportunities, supabaseEnabled, user]
  )

  const isAdmin = Boolean(supabaseEnabled ? profile?.is_admin : user)

  return (
    <StoreContext.Provider
      value={{
        isLoading,
        isDemoMode: !supabaseEnabled,
        isAdmin,
        user,
        profile,
        opportunities,
        bookmarks,
        applications,
        bookmarkedIds,
        getApplicationForOpportunity,
        signInDemo,
        signOut,
        saveProfile,
        toggleBookmark,
        markAsApplied,
        upsertApplicationStatus,
        createOpportunity,
        updateOpportunity,
        deleteOpportunity,
        upsertOpportunitiesByApplyUrl,
        refreshOpportunities,
      }}
    >
      {children}
    </StoreContext.Provider>
  )
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider')
  }
  return ctx
}
