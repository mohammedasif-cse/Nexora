import Link from 'next/link'
import { Sparkles } from 'lucide-react'

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white mt-16">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white font-bold text-sm">
                N
              </div>
              <span className="text-lg font-bold text-slate-900">
                Nex<span className="text-indigo-600">ora</span>
              </span>
            </Link>
            <p className="text-sm text-slate-500 leading-relaxed">
              Eligibility-first opportunity discovery for college students. Find
              hackathons, internships, and competitions built for your profile.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Discover
            </h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/explore?type=Hackathon" className="hover:text-indigo-600">
                  Hackathons
                </Link>
              </li>
              <li>
                <Link href="/explore?type=Internship" className="hover:text-indigo-600">
                  Internships
                </Link>
              </li>
              <li>
                <Link href="/explore?type=Competition" className="hover:text-indigo-600">
                  Competitions
                </Link>
              </li>
              <li>
                <Link href="/explore" className="hover:text-indigo-600">
                  All Opportunities
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Students
            </h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/dashboard" className="hover:text-indigo-600">
                  Application Tracker
                </Link>
              </li>
              <li>
                <Link href="/profile" className="hover:text-indigo-600">
                  Student Profile
                </Link>
              </li>
              <li>
                <Link href="/onboarding" className="hover:text-indigo-600">
                  Eligibility Setup
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Organizers
            </h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link
                  href="/post-opportunity"
                  className="inline-flex items-center gap-1.5 font-medium text-indigo-600 hover:text-indigo-700"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Post an Opportunity
                </Link>
              </li>
            </ul>
            <p className="mt-3 text-xs text-slate-400">
              Reach verified students across B.Tech, BCA, B.Sc, MBA, and more.
            </p>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} Nexora. Built for students.</p>
          <p>Eligibility-first matching • Zero spam</p>
        </div>
      </div>
    </footer>
  )
}
