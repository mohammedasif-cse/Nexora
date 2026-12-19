export type OpportunityType = 'Hackathon' | 'Internship' | 'Competition'

export type OpportunityMode = 'remote' | 'onsite' | 'hybrid'

export type OpportunityStatus = 'active' | 'closed'

export type ApplicationStatus =
  | 'Interested'
  | 'Applied'
  | 'Shortlisted'
  | 'Rejected'
  | 'Selected'

export type DegreeOption =
  | 'B.Tech'
  | 'B.E.'
  | 'BCA'
  | 'B.Sc'
  | 'M.Tech'
  | 'MCA'
  | 'M.Sc'
  | 'MBA'
  | 'BBA'
  | 'Ph.D'
  | 'Other'

export interface StudentProfile {
  id: string
  email: string
  full_name: string
  college: string
  degree: DegreeOption | string
  branch: string
  current_year: number | null
  graduation_year: number | null
  cgpa: number | null
  skills: string[]
  interests: string[]
  preferred_mode: OpportunityMode | ''
  preferred_locations: string[]
  opportunity_types: OpportunityType[]
  onboarding_completed: boolean
  is_admin?: boolean
  updated_at?: string
}

export type LinkStatus = 'unchecked' | 'ok' | 'broken' | 'unsure'

export interface Opportunity {
  id: string
  title: string
  type: OpportunityType
  organization: string
  logo: string
  description: string
  mode: OpportunityMode | 'offline' | null
  location: string | null
  stipend_or_prize: string
  start_date: string | null
  deadline: string
  team_size_min: number
  team_size_max: number
  required_skills: string[]
  eligible_degrees: string[]
  eligible_branches: string[]
  eligible_years: number[]
  min_cgpa: number
  apply_url: string
  posted_by: string
  status: OpportunityStatus
  source_name?: string | null
  last_verified?: string | null
  link_status?: LinkStatus
  link_checked_at?: string | null
  beginner_friendly?: boolean
  click_count?: number
  trending_score?: number
  created_at: string
}

export interface Bookmark {
  id?: string
  user_id: string
  opportunity_id: string
  created_at: string
}

export interface Application {
  id?: string
  user_id: string
  opportunity_id: string
  status: ApplicationStatus
  applied_date: string
  updated_at: string
}

export function isValidHttpsUrl(url?: string | null): boolean {
  if (!url) return false
  try {
    const parsed = new URL(url.trim())
    return parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export const DEGREE_OPTIONS: DegreeOption[] = [
  'B.Tech',
  'B.E.',
  'BCA',
  'B.Sc',
  'M.Tech',
  'MCA',
  'M.Sc',
  'MBA',
  'BBA',
  'Ph.D',
  'Other',
]

export const BRANCH_OPTIONS = [
  'Computer Science',
  'Information Technology',
  'Electronics & Communication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Data Science & AI',
  'Mathematics & Computing',
  'Design / HCI',
  'Business / Finance',
  'All Branches',
]

export const SKILL_SUGGESTIONS = [
  'React',
  'Next.js',
  'TypeScript',
  'Python',
  'Node.js',
  'Tailwind CSS',
  'PyTorch',
  'TensorFlow',
  'SQL',
  'Docker',
  'Figma',
  'Go',
  'Rust',
  'Java',
  'C++',
  'AWS',
  'Solidity',
  'Flutter',
  'Product Strategy',
  'Financial Modeling',
]

export const INTEREST_OPTIONS = [
  'AI/ML',
  'Web Dev',
  'Mobile Dev',
  'Design',
  'Finance',
  'Cloud & DevOps',
  'Cybersecurity',
  'Web3 / Blockchain',
  'Product Management',
  'Data Science',
  'Robotics',
  'Open Source',
]

export const LOCATION_SUGGESTIONS = [
  'Bengaluru',
  'Mumbai',
  'Delhi NCR',
  'Hyderabad',
  'Pune',
  'Chennai',
  'Remote (India)',
  'Remote (Global)',
]

export const OPPORTUNITY_TYPES: OpportunityType[] = [
  'Hackathon',
  'Internship',
  'Competition',
]

export const OPPORTUNITY_MODES: { value: OpportunityMode; label: string }[] = [
  { value: 'remote', label: 'Remote' },
  { value: 'onsite', label: 'Onsite' },
  { value: 'hybrid', label: 'Hybrid' },
]

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Interested',
  'Applied',
  'Shortlisted',
  'Selected',
  'Rejected',
]
