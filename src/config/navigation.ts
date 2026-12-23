import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  Target,
  Building2,
  UserCircle2,
  FileSignature,
  FileCheck2,
  Network,
  ClipboardList,
  Briefcase,
  FileText,
  Layers,
  FolderKanban,
  Users,
  Inbox,
  Database,
  FileStack,
  Compass,
  ClipboardCheck,
  Send,
  Kanban,
  CalendarDays,
  UsersRound,
  MessageSquareText,
  Award,
  Scale,
  BadgeCheck,
  ScrollText,
  ArrowLeftRight,
  UserCheck,
  ListChecks,
  Handshake,
  RefreshCcw,
  UserCog,
  Users2,
  CheckSquare,
  BellRing,
  SlidersHorizontal,
  Clock,
  TrendingUp,
  Percent,
  Receipt,
  CreditCard,
  AlertCircle,
  Wallet,
  Store,
  Banknote,
  PieChart,
  BarChart3,
  Bell,
  FolderOpen,
  History,
  Settings,
  Info,
} from 'lucide-react';
import type { NavGroupId } from './roles';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  badgeKey?:
    | 'leads'
    | 'requisitionsPending'
    | 'feedbackPending'
    | 'offerApprovalsPending'
    | 'overdueInvoices'
    | 'overdueTasks'
    | 'unreadNotifications';
}

export interface NavGroup {
  id: NavGroupId;
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'business_development',
    label: 'Business Development',
    items: [
      { id: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { id: 'recruitment-leads', label: 'Recruitment Leads', path: '/recruitment-leads', icon: Target, badgeKey: 'leads' },
      { id: 'clients', label: 'Client Companies', path: '/clients', icon: Building2 },
      { id: 'client-contacts', label: 'Client Contacts', path: '/client-contacts', icon: UserCircle2 },
      { id: 'proposals', label: 'Recruitment Proposals', path: '/proposals', icon: FileSignature },
      { id: 'agreements', label: 'Recruitment Agreements', path: '/agreements', icon: FileCheck2 },
    ],
  },
  {
    id: 'hiring_operations',
    label: 'Hiring Operations',
    items: [
      { id: 'departments', label: 'Hiring Departments', path: '/departments', icon: Network },
      { id: 'job-requisitions', label: 'Job Requisitions', path: '/job-requisitions', icon: ClipboardList, badgeKey: 'requisitionsPending' },
      { id: 'job-openings', label: 'Job Openings', path: '/job-openings', icon: Briefcase },
      { id: 'job-description-templates', label: 'JD Templates', path: '/job-description-templates', icon: FileText },
      { id: 'vacancies', label: 'Vacancy Management', path: '/vacancies', icon: Layers },
      { id: 'recruitment-projects', label: 'Recruitment Projects', path: '/recruitment-projects', icon: FolderKanban },
    ],
  },
  {
    id: 'candidate_management',
    label: 'Candidate Management',
    items: [
      { id: 'candidates', label: 'Candidate Directory', path: '/candidates', icon: Users },
      { id: 'applications', label: 'Candidate Applications', path: '/applications', icon: Inbox },
      { id: 'talent-pools', label: 'Talent Pools', path: '/talent-pools', icon: Database },
      { id: 'resumes', label: 'Resume Library', path: '/resumes', icon: FileStack },
      { id: 'candidate-sources', label: 'Candidate Sources', path: '/candidate-sources', icon: Compass },
      { id: 'screening', label: 'Screening Records', path: '/screening', icon: ClipboardCheck },
      { id: 'submissions', label: 'Candidate Submissions', path: '/submissions', icon: Send },
      { id: 'pipeline', label: 'Recruitment Pipeline', path: '/pipeline', icon: Kanban },
    ],
  },
  {
    id: 'interview_assessment',
    label: 'Interview & Assessment',
    items: [
      { id: 'interview-calendar', label: 'Interview Calendar', path: '/interview-calendar', icon: CalendarDays },
      { id: 'interview-panels', label: 'Interview Panels', path: '/interview-panels', icon: UsersRound },
      { id: 'interview-feedback', label: 'Interview Feedback', path: '/interview-feedback', icon: MessageSquareText, badgeKey: 'feedbackPending' },
      { id: 'assessments', label: 'Assessment Records', path: '/assessments', icon: Award },
      { id: 'hiring-decisions', label: 'Hiring Decisions', path: '/hiring-decisions', icon: Scale },
    ],
  },
  {
    id: 'offer_placement',
    label: 'Offer & Placement',
    items: [
      { id: 'offer-approvals', label: 'Offer Approvals', path: '/offer-approvals', icon: BadgeCheck, badgeKey: 'offerApprovalsPending' },
      { id: 'offers', label: 'Offer Management', path: '/offers', icon: ScrollText },
      { id: 'offer-negotiations', label: 'Offer Negotiations', path: '/offer-negotiations', icon: ArrowLeftRight },
      { id: 'joining-tracker', label: 'Joining Tracker', path: '/joining-tracker', icon: UserCheck },
      { id: 'onboarding', label: 'Candidate Onboarding', path: '/onboarding', icon: ListChecks },
      { id: 'placements', label: 'Placements', path: '/placements', icon: Handshake },
      { id: 'replacements', label: 'Guarantee & Replacement', path: '/replacements', icon: RefreshCcw },
    ],
  },
  {
    id: 'recruiter_operations',
    label: 'Recruiter Operations',
    items: [
      { id: 'recruiters', label: 'Recruiters', path: '/recruiters', icon: UserCog },
      { id: 'teams', label: 'Recruitment Teams', path: '/teams', icon: Users2 },
      { id: 'tasks', label: 'Recruiter Tasks', path: '/tasks', icon: CheckSquare, badgeKey: 'overdueTasks' },
      { id: 'follow-ups', label: 'Follow-ups', path: '/follow-ups', icon: BellRing },
      { id: 'resource-allocation', label: 'Resource Allocation', path: '/resource-allocation', icon: SlidersHorizontal },
      { id: 'timesheets', label: 'Timesheets', path: '/timesheets', icon: Clock },
      { id: 'recruiter-performance', label: 'Recruiter Performance', path: '/recruiter-performance', icon: TrendingUp },
    ],
  },
  {
    id: 'finance',
    label: 'Finance',
    items: [
      { id: 'placement-fees', label: 'Placement Fee Config', path: '/placement-fees', icon: Percent },
      { id: 'invoices', label: 'Client Invoices', path: '/invoices', icon: Receipt },
      { id: 'payments', label: 'Client Payments', path: '/payments', icon: CreditCard },
      { id: 'collections', label: 'Outstanding Collections', path: '/collections', icon: AlertCircle, badgeKey: 'overdueInvoices' },
      { id: 'expenses', label: 'Recruitment Expenses', path: '/expenses', icon: Wallet },
      { id: 'vendors', label: 'Vendor Management', path: '/vendors', icon: Store },
      { id: 'vendor-payments', label: 'Vendor Payments', path: '/vendor-payments', icon: Banknote },
      { id: 'profitability', label: 'Recruitment Profitability', path: '/profitability', icon: PieChart },
    ],
  },
  {
    id: 'business_intelligence',
    label: 'Business Intelligence',
    items: [
      { id: 'reports', label: 'Reports & Analytics', path: '/reports', icon: BarChart3 },
      { id: 'notifications', label: 'Notifications', path: '/notifications', icon: Bell, badgeKey: 'unreadNotifications' },
      { id: 'documents', label: 'Documents', path: '/documents', icon: FolderOpen },
      { id: 'activity', label: 'Activity History', path: '/activity', icon: History },
    ],
  },
  {
    id: 'system',
    label: 'System',
    items: [
      { id: 'settings', label: 'Settings', path: '/settings', icon: Settings },
      { id: 'about', label: 'About LEO TalentBridge', path: '/about', icon: Info },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);
