import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import type { LinkStatus } from '@/lib/types'

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
const CONCURRENCY = 4
const TIMEOUT_MS = 8000

function classifyStatus(statusCode: number): LinkStatus {
  if (statusCode >= 200 && statusCode < 400) return 'ok'
  if (statusCode === 404 || statusCode === 410) return 'broken'
  if (statusCode === 403 || statusCode === 429) return 'unsure'
  return 'unsure'
}

async function checkSingleUrl(url: string): Promise<{
  link_status: LinkStatus
  http_status: number | null
}> {
  if (!url || !url.startsWith('https://')) {
    return { link_status: 'broken', http_status: null }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    let res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': USER_AGENT },
    })

    // Some sites disallow HEAD (405); retry with GET
    if (res.status === 405) {
      res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: { 'User-Agent': USER_AGENT },
      })
    }

    return {
      link_status: classifyStatus(res.status),
      http_status: res.status,
    }
  } catch {
    return { link_status: 'broken', http_status: null }
  } finally {
    clearTimeout(timer)
  }
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let index = 0

  async function next() {
    while (index < items.length) {
      const current = index++
      results[current] = await worker(items[current])
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () =>
    next()
  )
  await Promise.all(workers)
  return results
}

export async function POST(request: Request) {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )

  if (!supabaseConfigured) {
    const body = (await request.json().catch(() => ({}))) as {
      items?: { id: string; apply_url: string }[]
    }
    const items = body.items ?? []
    const now = new Date().toISOString()
    const results = await runWithConcurrency(items, CONCURRENCY, async (item) => {
      const checked = await checkSingleUrl(item.apply_url)
      return {
        id: item.id,
        link_status: checked.link_status,
        http_status: checked.http_status,
        link_checked_at: now,
      }
    })
    return NextResponse.json({ results })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .maybeSingle()

  if (!profile?.is_admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const db = process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createAdminClient()
    : supabase

  const { data: activeOpps, error: fetchError } = await db
    .from('opportunities')
    .select('id, apply_url')
    .eq('status', 'active')

  if (fetchError) {
    return NextResponse.json({ error: fetchError.message }, { status: 500 })
  }

  const items = (activeOpps ?? []) as { id: string; apply_url: string }[]
  const now = new Date().toISOString()

  const results = await runWithConcurrency(items, CONCURRENCY, async (item) => {
    const checked = await checkSingleUrl(item.apply_url)
    await db
      .from('opportunities')
      .update({
        link_status: checked.link_status,
        link_checked_at: now,
      })
      .eq('id', item.id)

    return {
      id: item.id,
      link_status: checked.link_status,
      http_status: checked.http_status,
      link_checked_at: now,
    }
  })

  return NextResponse.json({ results })
}
