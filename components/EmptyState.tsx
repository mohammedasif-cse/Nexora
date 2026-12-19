import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  actionLabel?: string
  actionHref?: string
  onAction?: () => void
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="glass-card flex flex-col items-center justify-center rounded-2xl border-dashed border-white/20 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#18D5E8]/30 bg-[#18D5E8]/10 text-[#18D5E8]">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-[#F5F7FF]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#F5F7FF]/65">{description}</p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="btn-gradient mt-5 inline-flex items-center px-5 py-2.5 text-sm font-semibold"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionHref && (
        <button
          type="button"
          onClick={onAction}
          className="btn-gradient mt-5 inline-flex items-center px-5 py-2.5 text-sm font-semibold"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
