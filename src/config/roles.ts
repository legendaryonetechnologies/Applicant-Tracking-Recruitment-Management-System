export type UserRoleId =
  | 'administrator'
  | 'agency_owner'
  | 'bd_executive'
  | 'recruitment_manager'
  | 'recruiter'
  | 'hiring_manager'
  | 'interviewer'
  | 'hr_coordinator'
  | 'finance_executive';

export type NavGroupId =
  | 'business_development'
  | 'hiring_operations'
  | 'candidate_management'
  | 'interview_assessment'
  | 'offer_placement'
  | 'recruiter_operations'
  | 'finance'
  | 'business_intelligence'
  | 'system';

export interface RoleDefinition {
  id: UserRoleId;
  label: string;
  shortLabel: string;
  description: string;
  demoUserName: string;
  demoUserEmail: string;
  allowedGroups: NavGroupId[];
  canManageSettings: boolean;
  canApproveRequisitions: boolean;
  canMakeHiringDecisions: boolean;
  canApproveOffers: boolean;
  canManageFinance: boolean;
  canExportCandidates: boolean;
  canResetData: boolean;
  canManageReplacements: boolean;
  restrictedToAssignedOnly?: boolean;
}

export const ROLES: Record<UserRoleId, RoleDefinition> = {
  administrator: {
    id: 'administrator',
    label: 'Administrator',
    shortLabel: 'Admin',
    description: 'Full access to all modules, business settings, roles, backup, restore, and reports.',
    demoUserName: 'Aravind Narayanan',
    demoUserEmail: 'aravind.admin@example.com',
    allowedGroups: [
      'business_development',
      'hiring_operations',
      'candidate_management',
      'interview_assessment',
      'offer_placement',
      'recruiter_operations',
      'finance',
      'business_intelligence',
      'system',
    ],
    canManageSettings: true,
    canApproveRequisitions: true,
    canMakeHiringDecisions: true,
    canApproveOffers: true,
    canManageFinance: true,
    canExportCandidates: true,
    canResetData: true,
    canManageReplacements: true,
  },
  agency_owner: {
    id: 'agency_owner',
    label: 'Recruitment Agency Owner',
    shortLabel: 'Owner',
    description: 'Client relationships, hiring portfolio, placement revenue, recruiter workload, and profitability.',
    demoUserName: 'Meenakshi Sundaram',
    demoUserEmail: 'meenakshi.owner@example.com',
    allowedGroups: [
      'business_development',
      'hiring_operations',
      'candidate_management',
      'interview_assessment',
      'offer_placement',
      'recruiter_operations',
      'finance',
      'business_intelligence',
      'system',
    ],
    canManageSettings: false,
    canApproveRequisitions: true,
    canMakeHiringDecisions: true,
    canApproveOffers: true,
    canManageFinance: true,
    canExportCandidates: true,
    canResetData: false,
    canManageReplacements: true,
  },
  bd_executive: {
    id: 'bd_executive',
    label: 'Business Development Executive',
    shortLabel: 'BD Exec',
    description: 'Recruitment leads, client companies, proposals, agreements, and follow-ups.',
    demoUserName: 'Karthik Rajan',
    demoUserEmail: 'karthik.bd@example.com',
    allowedGroups: ['business_development', 'hiring_operations', 'recruiter_operations', 'business_intelligence', 'system'],
    canManageSettings: false,
    canApproveRequisitions: false,
    canMakeHiringDecisions: false,
    canApproveOffers: false,
    canManageFinance: false,
    canExportCandidates: false,
    canResetData: false,
    canManageReplacements: false,
  },
  recruitment_manager: {
    id: 'recruitment_manager',
    label: 'Recruitment Manager',
    shortLabel: 'Rec Mgr',
    description: 'Job openings, hiring pipeline, recruiter assignments, submissions, interviews, and offer approvals.',
    demoUserName: 'Priya Venkatesh',
    demoUserEmail: 'priya.manager@example.com',
    allowedGroups: [
      'business_development',
      'hiring_operations',
      'candidate_management',
      'interview_assessment',
      'offer_placement',
      'recruiter_operations',
      'business_intelligence',
      'system',
    ],
    canManageSettings: false,
    canApproveRequisitions: true,
    canMakeHiringDecisions: true,
    canApproveOffers: true,
    canManageFinance: false,
    canExportCandidates: true,
    canResetData: false,
    canManageReplacements: true,
  },
  recruiter: {
    id: 'recruiter',
    label: 'Recruiter',
    shortLabel: 'Recruiter',
    description: 'Candidate profiles, applications, screening documentation, interview coordination, and follow-ups.',
    demoUserName: 'Divya Bharathi',
    demoUserEmail: 'divya.recruiter@example.com',
    allowedGroups: [
      'business_development',
      'hiring_operations',
      'candidate_management',
      'interview_assessment',
      'offer_placement',
      'recruiter_operations',
      'business_intelligence',
      'system',
    ],
    canManageSettings: false,
    canApproveRequisitions: false,
    canMakeHiringDecisions: false,
    canApproveOffers: false,
    canManageFinance: false,
    canExportCandidates: true,
    canResetData: false,
    canManageReplacements: false,
  },
  hiring_manager: {
    id: 'hiring_manager',
    label: 'Hiring Manager',
    shortLabel: 'Hiring Mgr',
    description: 'Job requisitions, assigned applications, interview feedback, and human-reviewed hiring decisions.',
    demoUserName: 'Senthil Kumar',
    demoUserEmail: 'senthil.hm@example.com',
    allowedGroups: [
      'hiring_operations',
      'candidate_management',
      'interview_assessment',
      'offer_placement',
      'business_intelligence',
      'system',
    ],
    canManageSettings: false,
    canApproveRequisitions: true,
    canMakeHiringDecisions: true,
    canApproveOffers: true,
    canManageFinance: false,
    canExportCandidates: false,
    canResetData: false,
    canManageReplacements: false,
  },
  interviewer: {
    id: 'interviewer',
    label: 'Interviewer',
    shortLabel: 'Interviewer',
    description: 'Assigned interviews, job-related evaluation criteria, and structured feedback records.',
    demoUserName: 'Anitha Krishnan',
    demoUserEmail: 'anitha.interviewer@example.com',
    allowedGroups: ['interview_assessment', 'business_intelligence', 'system'],
    canManageSettings: false,
    canApproveRequisitions: false,
    canMakeHiringDecisions: false,
    canApproveOffers: false,
    canManageFinance: false,
    canExportCandidates: false,
    canResetData: false,
    canManageReplacements: false,
    restrictedToAssignedOnly: true,
  },
  hr_coordinator: {
    id: 'hr_coordinator',
    label: 'HR Coordinator',
    shortLabel: 'HR Coord',
    description: 'Offer documents, joining records, onboarding, and placement documentation.',
    demoUserName: 'Lakshmi Narasimhan',
    demoUserEmail: 'lakshmi.hr@example.com',
    allowedGroups: [
      'candidate_management',
      'interview_assessment',
      'offer_placement',
      'recruiter_operations',
      'business_intelligence',
      'system',
    ],
    canManageSettings: false,
    canApproveRequisitions: false,
    canMakeHiringDecisions: false,
    canApproveOffers: false,
    canManageFinance: false,
    canExportCandidates: true,
    canResetData: false,
    canManageReplacements: true,
  },
  finance_executive: {
    id: 'finance_executive',
    label: 'Finance Executive',
    shortLabel: 'Finance',
    description: 'Placement fees, invoices, payments, expenses, vendor payments, and profitability.',
    demoUserName: 'Rajeshwari Mohan',
    demoUserEmail: 'rajeshwari.finance@example.com',
    allowedGroups: ['offer_placement', 'finance', 'business_intelligence', 'system'],
    canManageSettings: false,
    canApproveRequisitions: false,
    canMakeHiringDecisions: false,
    canApproveOffers: false,
    canManageFinance: true,
    canExportCandidates: false,
    canResetData: false,
    canManageReplacements: true,
  },
};

export const ROLE_LIST = Object.values(ROLES);
