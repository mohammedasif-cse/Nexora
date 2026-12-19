'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Compass,
  LayoutDashboard,
  PlusCircle,
  Sparkles,
  User,
  LogOut,
  LogIn,
  ShieldCheck,
} from 'lucide-react'
import { useStore } from '@/lib/store'

const NAV_LINKS = [
  { href: '/', label: 'Home', shortLabel: 'Home', icon: Sparkles },
  { href: '/explore', label: 'Explore', shortLabel: 'Explore', icon: Compass },
  { href: '/dashboard', label: 'My Dashboard', shortLabel: 'Dashboard', icon: LayoutDashboard },
  { href: '/post-opportunity', label: 'Post Opportunity', shortLabel: 'Post', icon: PlusCircle },
]

export function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, profile, isAdmin, signOut } = useStore()

  const links = isAdmin
    ? [...NAV_LINKS, { href: '/admin', label: 'Admin', shortLabel: 'Admin', icon: ShieldCheck }]
    : NAV_LINKS

  const handleSignOut = async () => {
    await signOut()
    router.push('/')
  }

  return (
    <>
      {/* Fixed Top Navigation */}
      <header className="fixed top-0 inset-x-0 z-40 h-16 border-b border-white/10 bg-[#010712]/75 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#7022FC] to-[#2196FF] text-[#F5F7FF] font-bold shadow-[0_0_20px_rgba(112,34,252,0.5)] transition-transform group-hover:scale-105">
              N
            </div>
            <span className="font-display text-2xl tracking-tight text-[#F5F7FF]">
              Nex<span className="italic text-[#18D5E8]">ora</span>
            </span>
          </Link>

          {/* Desktop Pill Navigation (>= 760px) */}
          <nav
            aria-label="Primary"
            className="hidden min-[760px]:flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1 backdrop-blur-md"
          >
            {links.map((item) => {
              const Icon = item.icon
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-all ${
                    active
                      ? 'bg-gradient-to-r from-[#7022FC] to-[#2196FF] text-[#F5F7FF] shadow-[0_0_18px_rgba(33,150,255,0.45)]'
                      : 'text-[#F5F7FF]/70 hover:text-[#F5F7FF] hover:bg-white/[0.07]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          {/* Auth / Profile Actions */}
          <div className="flex items-center gap-2.5">
            {user ? (
              <>
                <Link
                  href="/profile"
                  className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all ${
                    pathname.startsWith('/profile')
                      ? 'border-[#18D5E8]/60 bg-[#18D5E8]/15 text-[#18D5E8] shadow-[0_0_16px_rgba(24,213,232,0.25)]'
                      : 'border-white/15 bg-white/[0.05] text-[#F5F7FF]/90 hover:border-[#18D5E8]/40 hover:bg-white/[0.09]'
                  }`}
                >
                  <User className="h-4 w-4 text-[#18D5E8]" />
                  <span className="max-w-[110px] sm:max-w-[140px] truncate">
                    {profile?.full_name || user.email.split('@')[0]}
                  </span>
                </Link>
                <button
                  onClick={handleSignOut}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded-full border border-white/10 bg-white/[0.04] p-2 text-[#F5F7FF]/70 hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-200 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="btn-gradient inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold"
              >
                <LogIn className="h-4 w-4" />
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar (< 760px) */}
      <nav
        aria-label="Mobile navigation"
        className="min-[760px]:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-[#010712]/90 backdrop-blur-xl px-2 py-1.5"
      >
        <div className="mx-auto flex max-w-md items-center justify-around gap-1">
          {links.map((item) => {
            const Icon = item.icon
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 px-2 text-[11px] font-medium transition-all ${
                  active
                    ? 'bg-gradient-to-r from-[#7022FC]/90 to-[#2196FF]/90 text-[#F5F7FF] shadow-[0_0_14px_rgba(33,150,255,0.4)]'
                    : 'text-[#F5F7FF]/65 hover:text-[#F5F7FF]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate">{item.shortLabel}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </>
  )
}
