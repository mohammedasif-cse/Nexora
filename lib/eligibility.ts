import type { Opportunity, StudentProfile } from './types'

export interface DeadlineInfo {
  label: string
  daysRemaining: number
  hoursRemaining: number
  isExpired: boolean
  isUrgent: boolean // closing within 3 days
}

/**
 * Computes human-readable deadline countdown and urgency flag (<= 3 days).
 */
export function getDeadlineInfo(deadlineIso: string, now = new Date()): DeadlineInfo {
  const deadline = new Date(deadlineIso)
  const diffMs = deadline.getTime() - now.getTime()

  if (Number.isNaN(diffMs) || diffMs <= 0) {
    return {
      label: 'Closed',
      daysRemaining: 0,
      hoursRemaining: 0,
      isExpired: true,
      isUrgent: false,
    }
  }

  const totalHours = Math.ceil(diffMs / (1000 * 60 * 60))
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  const hours = totalHours % 24
  const isUrgent = diffMs <= 3 * 24 * 60 * 60 * 1000

  let label: string
  if (days === 0) {
    label = totalHours <= 1 ? 'Closes in <1h' : `${totalHours}h left`
  } else if (days === 1) {
    label = hours > 0 ? `1d ${hours}h left` : '1 day left'
  } else if (days <= 3) {
    label = `${days}d ${hours}h left`
  } else {
    label = `${days} days left`
  }

  return {
    label,
    daysRemaining: days,
    hoursRemaining: totalHours,
    isExpired: false,
    isUrgent,
  }
}

export interface EligibilityResult {
  eligible: boolean
  score: number // 0 - 100 recommendation match
  reasons: string[]
  matchedSkills: string[]
  missingSkills: string[]
}

/**
 * Evaluates a student's eligibility and recommendation match score for an opportunity.
 */
export function evaluateOpportunityMatch(
  opportunity: Opportunity,
  profile: StudentProfile | null
): EligibilityResult {
  if (!profile) {
    return {
      eligible: true,
      score: 50,
      reasons: [],
      matchedSkills: [],
      missingSkills: opportunity.required_skills,
    }
  }

  const reasons: string[] = []
  let eligible = true

  // Degree check
  if (
    opportunity.eligible_degrees.length > 0 &&
    !opportunity.eligible_degrees.includes('All') &&
    profile.degree
  ) {
    const degreeOk = opportunity.eligible_degrees.some(
      (d) => d.toLowerCase() === profile.degree.toLowerCase()
    )
    if (!degreeOk) {
      eligible = false
      reasons.push(`Requires ${opportunity.eligible_degrees.join(' / ')}`)
    }
  }

  // Branch check
  if (
    opportunity.eligible_branches.length > 0 &&
    !opportunity.eligible_branches.includes('All Branches') &&
    profile.branch
  ) {
    const branchOk = opportunity.eligible_branches.some(
      (b) => b.toLowerCase() === profile.branch.toLowerCase()
    )
    if (!branchOk) {
      eligible = false
      reasons.push(`Open to ${opportunity.eligible_branches.join(', ')}`)
    }
  }

  // Year check
  if (
    opportunity.eligible_years.length > 0 &&
    profile.current_year !== null
  ) {
    if (!opportunity.eligible_years.includes(profile.current_year)) {
      eligible = false
      reasons.push(`For year ${opportunity.eligible_years.join(', ')} students`)
    }
  }

  // CGPA check
  if (
    opportunity.min_cgpa > 0 &&
    profile.cgpa !== null &&
    profile.cgpa < opportunity.min_cgpa
  ) {
    eligible = false
    reasons.push(`Minimum ${opportunity.min_cgpa} CGPA required`)
  }

  // Skill match
  const studentSkillsLower = new Set(profile.skills.map((s) => s.toLowerCase()))
  const matchedSkills = opportunity.required_skills.filter((s) =>
    studentSkillsLower.has(s.toLowerCase())
  )
  const missingSkills = opportunity.required_skills.filter(
    (s) => !studentSkillsLower.has(s.toLowerCase())
  )

  // Compute recommendation score (0-100)
  let score = eligible ? 45 : 10

  if (opportunity.required_skills.length > 0) {
    score += Math.round((matchedSkills.length / opportunity.required_skills.length) * 30)
  } else {
    score += 20
  }

  if (profile.opportunity_types.includes(opportunity.type)) {
    score += 10
  }

  if (profile.preferred_mode && profile.preferred_mode === opportunity.mode) {
    score += 10
  }

  const interestMatch = profile.interests.some((interest) =>
    `${opportunity.title} ${opportunity.description} ${opportunity.required_skills.join(' ')}`
      .toLowerCase()
      .includes(interest.toLowerCase().split('/')[0])
  )
  if (interestMatch) {
    score += 5
  }

  return {
    eligible,
    score: Math.min(100, Math.max(0, score)),
    reasons,
    matchedSkills,
    missingSkills,
  }
}

export interface ProfileCompleteness {
  percentage: number
  completedCount: number
  totalCount: number
  missingFields: string[]
}

const COMPLETENESS_CHECKS: {
  label: string
  check: (p: StudentProfile) => boolean
}[] = [
  { label: 'Full name', check: (p) => Boolean(p.full_name?.trim()) },
  { label: 'College', check: (p) => Boolean(p.college?.trim()) },
  { label: 'Degree', check: (p) => Boolean(p.degree?.trim()) },
  { label: 'Branch / Major', check: (p) => Boolean(p.branch?.trim()) },
  { label: 'Current year', check: (p) => p.current_year !== null },
  { label: 'Graduation year', check: (p) => p.graduation_year !== null },
  { label: 'CGPA', check: (p) => p.cgpa !== null },
  { label: 'Skills', check: (p) => p.skills.length > 0 },
  { label: 'Interests', check: (p) => p.interests.length > 0 },
  { label: 'Preferred mode', check: (p) => Boolean(p.preferred_mode) },
  { label: 'Preferred locations', check: (p) => p.preferred_locations.length > 0 },
  { label: 'Opportunity types', check: (p) => p.opportunity_types.length > 0 },
]

export function calculateProfileCompleteness(
  profile: StudentProfile | null
): ProfileCompleteness {
  if (!profile) {
    return {
      percentage: 0,
      completedCount: 0,
      totalCount: COMPLETENESS_CHECKS.length,
      missingFields: COMPLETENESS_CHECKS.map((c) => c.label),
    }
  }

  const missingFields: string[] = []
  let completedCount = 0

  for (const item of COMPLETENESS_CHECKS) {
    if (item.check(profile)) {
      completedCount += 1
    } else {
      missingFields.push(item.label)
    }
  }

  const percentage = Math.round((completedCount / COMPLETENESS_CHECKS.length) * 100)

  return {
    percentage,
    completedCount,
    totalCount: COMPLETENESS_CHECKS.length,
    missingFields,
  }
}
