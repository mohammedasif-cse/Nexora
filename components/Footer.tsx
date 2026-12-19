import Link from 'next/link'
import { Sparkles } from 'lucide-react'

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#010712]/80 backdrop-blur-xl mt-16 pb-24 min-[760px]:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#7022FC] to-[#2196FF] text-[#F5F7FF] font-bold text-sm shadow-[0_0_16px_rgba(112,34,252,0.45)]">
                N
              </div>
              <span className="font-display text-xl text-[#F5F7FF]">
                Nex<span className="italic text-[#18D5E8]">ora</span>
              </span>
            </Link>
            <p className="text-sm text-[#F5F7FF]/60 leading-relaxed">
              Eligibility-first opportunity discovery for college students. Find
              hackathons, internships, and competitions built for your profile.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F5F7FF]/45 mb-3">
              Discover
            </h3>
            <ul className="space-y-2 text-sm text-[#F5F7FF]/70">
              <li>
                <Link href="/explore?type=Hackathon" className="hover:text-[#18D5E8] transition-colors">
                  Hackathons
                </Link>
              </li>
              <li>
                <Link href="/explore?type=Internship" className="hover:text-[#18D5E8] transition-colors">
                  Internships
                </Link>
              </li>
              <li>
                <Link href="/explore?type=Competition" className="hover:text-[#18D5E8] transition-colors">
                  Competitions
                </Link>
              </li>
              <li>
                <Link href="/explore" className="hover:text-[#18D5E8] transition-colors">
                  All Opportunities
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F5F7FF]/45 mb-3">
              Students
            </h3>
            <ul className="space-y-2 text-sm text-[#F5F7FF]/70">
              <li>
                <Link href="/dashboard" className="hover:text-[#18D5E8] transition-colors">
                  Application Tracker
                </Link>
              </li>
              <li>
                <Link href="/profile" className="hover:text-[#18D5E8] transition-colors">
                  Student Profile
                </Link>
              </li>
              <li>
                <Link href="/onboarding" className="hover:text-[#18D5E8] transition-colors">
                  Eligibility Setup
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F5F7FF]/45 mb-3">
              Organizers
            </h3>
            <ul className="space-y-2 text-sm text-[#F5F7FF]/70">
              <li>
                <Link
                  href="/post-opportunity"
                  className="inline-flex items-center gap-1.5 font-medium text-[#18D5E8] hover:text-[#2196FF] transition-colors"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Post an Opportunity
                </Link>
              </li>
            </ul>
            <p className="mt-3 text-xs text-[#F5F7FF]/45">
              Reach verified students across B.Tech, BCA, B.Sc, MBA, and more.
            </p>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#F5F7FF]/45">
          <p>© {new Date().getFullYear()} Nexora. Built for students.</p>
          <p>Eligibility-first matching • Zero spam</p>
        </div>
      </div>
    </footer>
  )
}
