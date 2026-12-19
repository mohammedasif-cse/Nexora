import type { Metadata } from 'next'
import { Instrument_Serif, Inter } from 'next/font/google'
import { Toaster } from 'sonner'
import './globals.css'
import { StoreProvider } from '@/lib/store'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { AnimatedBackground } from '@/components/AnimatedBackground'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-instrument-serif',
})

export const metadata: Metadata = {
  title: 'Nexora — Eligibility-First Student Opportunities',
  description:
    'Discover hackathons, internships, and competitions matched to your degree, skills, and goals.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} ${instrumentSerif.variable} dark`}>
      <body className="min-h-screen flex flex-col font-sans bg-[#010712] text-[#F5F7FF]">
        <AnimatedBackground />
        <StoreProvider>
          <Navbar />
          <main className="flex-1 pt-16 pb-24 md:pb-0">{children}</main>
          <Footer />
          <Toaster
            position="bottom-right"
            theme="dark"
            richColors
            toastOptions={{
              style: {
                background: 'rgba(11, 18, 36, 0.92)',
                border: '1px solid rgba(245, 247, 255, 0.15)',
                color: '#F5F7FF',
                backdropFilter: 'blur(16px)',
              },
            }}
          />
        </StoreProvider>
      </body>
    </html>
  )
}
