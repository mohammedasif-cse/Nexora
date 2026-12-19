'use client'

import React from 'react'

export function AnimatedBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#010712]"
    >
      {/* Faint moving grid */}
      <div className="bg-grid-animated absolute inset-0 opacity-70" />

      {/* Three slowly drifting blurred colour blobs */}
      <div
        className="blob-one absolute -top-36 -left-32 h-[30rem] w-[30rem] rounded-full opacity-35 blur-[130px]"
        style={{ background: 'radial-gradient(circle, #7022FC 0%, transparent 70%)' }}
      />
      <div
        className="blob-two absolute top-1/3 -right-32 h-[32rem] w-[32rem] rounded-full opacity-30 blur-[140px]"
        style={{ background: 'radial-gradient(circle, #2196FF 0%, transparent 70%)' }}
      />
      <div
        className="blob-three absolute -bottom-40 left-1/3 h-[28rem] w-[28rem] rounded-full opacity-25 blur-[130px]"
        style={{ background: 'radial-gradient(circle, #18D5E8 0%, transparent 70%)' }}
      />

      {/* Subtle vignette for contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 20%, transparent 0%, rgba(1, 7, 18, 0.55) 85%)',
        }}
      />
    </div>
  )
}
