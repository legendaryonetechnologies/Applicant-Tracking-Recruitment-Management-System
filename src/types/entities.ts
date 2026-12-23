export type RecordBase = {
  id: string;
  createdAt: string;
  updatedAt: string;
  archived?: boolean;
};

export type NumberSequenceKey =
  | 'RLD'
  | 'CLI'
  | 'CNT'
  | 'PRP'
  | 'AGR'
  | 'DEP'
  | 'REQ'
  | 'JOB'
  | 'JDT'
  | 'PRJ'
  | 'CAN'
  | 'RES'
  | 'APP'
  | 'TPL'
  | 'SRC'
  | 'SCR'
  | 'SUB'
  | 'INT'
  | 'PNL'
  | 'FBK'
  | 'ASM'
  | 'DEC'
  | 'OFA'
  | 'OFR'
  | 'NEG'
  | 'JOIN'
  | 'ONB'
  | 'PLC'
  | 'REP'
  | 'REC'
  | 'TEAM'
  | 'TSK'
  | 'FOL'
  | 'TSH'
  | 'INV'
  | 'PAY'
  | 'CRN'
  | 'EXP'
  | 'VND'
  | 'VPY'
  | 'DOC';

export interface NumberSequence {
  key: NumberSequenceKey;
  prefix: string;
  nextValue: number;
}

export interface Branch extends RecordBase {
  code: string;
  name: string;
  city: string;
  state: string;
  address: string;
  phone: string;
  email: string;
  active: boolean;
}

export interface RecruitmentTeam extends RecordBase {
  reference: string;
  name: string;
  branchId: string;
  teamLeadId: string;
  memberIds: string[];
  supportedCategories: string[];
  assignedClientIds: string[];
  workingHours: string;
  status: 'Active' | 'Inactive';
}

export interface Recruiter extends RecordBase {
  reference: string;
  fullName: string;
  phone: string;
  email: string;
  branchId: string;
  teamId: string;
  designation: string;
  specializations: string[];
  experienceYears: number;
  assignedClientIds: string[];
  workingHoursPerWeek: number;
  hourlyCostPaise: number;
  availability: 'Available' | 'Partial' | 'On Leave';
  notes: string;
}

export type EngagementType =
  | 'Permanent Recruitment'
  | 'Executive Search'
  | 'Contract Staffing Coordination'
  | 'Campus Recruitment'
  | 'Bulk Hiring'
  | 'Recruitment Process Support';

export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Qualified'
  | 'Requirements Recorded'
  | 'Proposal Prepared'
  | 'Negotiation'
  | 'Won'
  | 'Lost'
  | 'On Hold';

export interface RecruitmentLead extends RecordBase {
  reference: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  industry: string;
  location: string;
  requirement: string;
  potentialOpenings: number;
  urgency: 'Low' | 'Medium' | 'High' | 'Urgent';
  engagementType: EngagementType;
  estimatedValuePaise: number;
  source: string;
  assignedExecutiveId: string;
  followUpDate: string;
  status: LeadStatus;
  convertedClientId?: string;
  notes: string;
}

export type ClientCategory =
  | 'IT Company'
  | 'Manufacturing Company'
  | 'Retail Business'
  | 'Healthcare Organisation'
  | 'Educational Institution'
  | 'Logistics Company'
  | 'Financial Services Company'
  | 'Startup'
  | 'Enterprise'
  | 'Hospitality Business'
  | 'Professional Services Firm';

export interface Client extends RecordBase {
  reference: string;
  companyName: string;
  industry: ClientCategory;
  description: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  website: string;
  taxReference: string;
  paymentTermsDays: number;
  accountManagerId: string;
  agreementStatus: 'Active' | 'Pending' | 'Expired' | 'None';
  branchId: string;
  notes: string;
}

export type ClientContactRole =
  | 'Human Resource Manager'
  | 'Talent Acquisition Manager'
  | 'Hiring Manager'
  | 'Department Head'
  | 'Interview Coordinator'
  | 'Finance Contact'
  | 'Authorized Agreement Reviewer';

export interface ClientContact extends RecordBase {
  reference: string;
  clientId: string;
  name: string;
  designation: string;
  department: string;
  role: ClientContactRole;
  phone: string;
  email: string;
  approvalResponsibility: string;
  isPrimary: boolean;
  notes: string;
}

export type FeeModel =
  | 'Fixed Placement Fee'
  | 'Percentage of Annual Compensation'
  | 'Fixed Project Recruitment Fee'
  | 'Retainer Fee'
  | 'Milestone-Based Fee';

export type ProposalStatus =
  | 'Draft'
  | 'Under Review'
  | 'Issued'
  | 'Negotiation'
  | 'Approved'
  | 'Rejected'
  | 'Expired'
  | 'Converted';

export interface RecruitmentProposal extends RecordBase {
  reference: string;
  clientId: string;
  leadId?: string;
  engagementType: EngagementType;
  hiringRequirements: string;
  expectedVacancyCount: number;
  scope: string;
  deliveryProcess: string;
  feeModel: FeeModel;
  feeAmountPaise: number;
  feePercentage?: number;
  paymentTermsDays: number;
  replacementPeriodDays: number;
  exclusions: string;
  reportingFrequency: string;
  validityDate: string;
  status: ProposalStatus;
  convertedAgreementId?: string;
  notes: string;
}

export type AgreementStatus =
  | 'Draft'
  | 'Review Pending'
  | 'Issued'
  | 'Recorded Accepted'
  | 'Active'
  | 'Expired'
  | 'Suspended'
  | 'Completed'
  | 'Cancelled';

export interface RecruitmentAgreement extends RecordBase {
  reference: string;
  clientId: string;
  proposalId?: string;
  engagementCategory: EngagementType;
  startDate: string;
  endDate: string;
  coveredCategories: string[];
  feeModel: FeeModel;
  fixedFeePaise: number;
  feePercentage: number;
  billingTrigger: 'On Joining' | 'On Offer Acceptance' | '30 Days Post Joining' | 'Milestone Completion' | 'Monthly Retainer';
  paymentTermsDays: number;
  replacementPeriodDays: number;
  replacementTerms: string;
  exclusions: string;
  accountManagerId: string;
  acceptanceReference: string;
  status: AgreementStatus;
  notes: string;
}

export interface HiringDepartment extends RecordBase {
  reference: string;
  clientId: string;
  name: string;
  code: string;
  departmentHead: string;
  hiringManager: string;
  approvalRoles: string[];
  active: boolean;
}

export type EmploymentType =
  | 'Full-Time'
  | 'Part-Time'
  | 'Contract'
  | 'Temporary'
  | 'Internship'
  | 'Consultancy';

export type WorkArrangement = 'On-site' | 'Hybrid' | 'Remote';

export type RequisitionStatus =
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Converted to Opening'
  | 'Cancelled';

export interface JobRequisition extends RecordBase {
  reference: string;
  clientId: string;
  departmentId: string;
  title: string;
  employmentType: EmploymentType;
  requestedVacancies: number;
  positionType: 'New Position' | 'Replacement';
  location: string;
  workArrangement: WorkArrangement;
  responsibilities: string;
  requiredSkills: string[];
  preferredSkills: string[];
  minExperienceYears: number;
  maxExperienceYears: number;
  minSalaryPaise: number;
  maxSalaryPaise: number;
  requestedHiringDate: string;
  hiringManager: string;
  requestReason: string;
  approvalNotes: string;
  approvedBy?: string;
  approvedAt?: string;
  convertedJobId?: string;
  status: RequisitionStatus;
}

export type JobStatus =
  | 'Draft'
  | 'Open'
  | 'Sourcing'
  | 'Interviewing'
  | 'Offer Stage'
  | 'On Hold'
  | 'Partially Filled'
  | 'Filled'
  | 'Closed'
  | 'Cancelled';

export interface JobOpening extends RecordBase {
  reference: string;
  title: string;
  clientId: string;
  departmentId: string;
  requisitionId?: string;
  projectId?: string;
  category: string;
  description: string;
  approvedVacancies: number;
  cancelledVacancies: number;
  employmentType: EmploymentType;
  workArrangement: WorkArrangement;
  location: string;
  qualifications: string;
  requiredSkills: string[];
  preferredSkills: string[];
  minExperienceYears: number;
  maxExperienceYears: number;
  minSalaryPaise: number;
  maxSalaryPaise: number;
  startDate: string;
  targetClosureDate: string;
  assignedRecruiterIds: string[];
  hiringManager: string;
  interviewStages: string[];
  branchId: string;
  status: JobStatus;
}

export interface JobDescriptionTemplate extends RecordBase {
  reference: string;
  name: string;
  category: string;
  roleSummary: string;
  responsibilities: string;
  requiredSkills: string[];
  preferredSkills: string[];
  qualifications: string;
  workArrangement: WorkArrangement;
  interviewStages: string[];
  notes: string;
  status: 'Active' | 'Draft' | 'Archived';
}

export interface RecruitmentProject extends RecordBase {
  reference: string;
  name: string;
  clientId: string;
  agreementId?: string;
  targetVacancies: number;
  projectManagerId: string;
  teamId: string;
  startDate: string;
  targetCompletionDate: string;
  reportingRequirements: string;
  feeConfigSummary: string;
  status: 'Planning' | 'Active' | 'On Hold' | 'Completed' | 'Cancelled';
  notes: string;
}

export type DataUsePermissionState =
  | 'Fictional Permission Recorded'
  | 'Review Required'
  | 'Restricted'
  | 'Withdrawn'
  | 'Archived';

export type CandidateSourceCategory =
  | 'Direct Application'
  | 'Employee Referral'
  | 'Client Referral'
  | 'Internal Talent Pool'
  | 'Recruitment Partner'
  | 'Sample Job Portal Record'
  | 'Campus Recruitment'
  | 'Career Event'
  | 'Other Configured Source';

export interface CandidateEmploymentRecord {
  company: string;
  title: string;
  duration: string;
  summary: string;
}

export interface CandidateEducationRecord {
  institution: string;
  qualification: string;
  year: string;
}

export interface Candidate extends RecordBase {
  reference: string;
  fullName: string;
  anonymousId: string;
  email: string;
  phone: string;
  headline: string;
  city: string;
  preferredLocations: string[];
  qualifications: string;
  employmentHistory: CandidateEmploymentRecord[];
  educationHistory: CandidateEducationRecord[];
  skills: string[];
  experienceYears: number;
  preferredRole: string;
  expectedCompensationPaise?: number;
  noticePeriodDays: number;
  availabilityDate: string;
  preferredEmploymentType: EmploymentType;
  preferredWorkArrangement: WorkArrangement;
  portfolioPlaceholder: string;
  source: CandidateSourceCategory;
  permissionState: DataUsePermissionState;
  assignedRecruiterId: string;
  profileStatus: 'Active' | 'Passive' | 'Placed' | 'Withdrawn' | 'Archived';
  notes: string;
}

export interface ResumeVersion extends RecordBase {
  reference: string;
  candidateId: string;
  title: string;
  version: string;
  fileType: 'PDF' | 'DOCX' | 'TXT';
  fileName: string;
  uploadDate: string;
  source: string;
  summary: string;
  reviewerId?: string;
  status: 'Active' | 'Superseded' | 'Archived';
  notes: string;
}

export interface TalentPool extends RecordBase {
  reference: string;
  name: string;
  description: string;
  skillTags: string[];
  assignedRecruiterId: string;
  memberCandidateIds: string[];
  lastReviewDate: string;
  permissionState: DataUsePermissionState;
  status: 'Active' | 'Archived';
}

export interface CandidateSourceRecord extends RecordBase {
  reference: string;
  candidateId: string;
  sourceCategory: CandidateSourceCategory;
  applicationId?: string;
  recordedDate: string;
  assignedRecruiterId: string;
  sourceReference: string;
  permissionState: DataUsePermissionState;
  notes: string;
}

export type ApplicationStage =
  | 'Applied'
  | 'Screening Pending'
  | 'Screening Recorded'
  | 'Submitted to Client — Demo'
  | 'Interview Scheduled'
  | 'Interview Review'
  | 'Assessment Pending'
  | 'Decision Pending'
  | 'Offer Pending'
  | 'Offer Recorded'
  | 'Offer Accepted'
  | 'Joining Pending'
  | 'Joined'
  | 'Withdrawn'
  | 'Not Selected'
  | 'On Hold';

export interface StageHistoryEntry {
  fromStage: ApplicationStage | null;
  toStage: ApplicationStage;
  changedAt: string;
  changedBy: string;
  reason?: string;
}

export interface CandidateApplication extends RecordBase {
  reference: string;
  candidateId: string;
  jobOpeningId: string;
  clientId: string;
  applicationDate: string;
  source: CandidateSourceCategory;
  assignedRecruiterId: string;
  resumeVersionId?: string;
  interestConfirmed: boolean;
  stage: ApplicationStage;
  stageHistory: StageHistoryEntry[];
  availabilityNotes: string;
  compensationNotes: string;
  followUpDate: string;
  notes: string;
}

export type ScreeningChecklistStatus = 'Evidence Recorded' | 'Clarification Required' | 'Not Yet Reviewed';

export type ScreeningOutcome =
  | 'Review Pending'
  | 'Further Information Required'
  | 'Proceed to Interview'
  | 'Hold'
  | 'Not Selected — Recorded Decision';

export interface ScreeningRecord extends RecordBase {
  reference: string;
  candidateId: string;
  applicationId: string;
  jobOpeningId: string;
  recruiterId: string;
  screeningDate: string;
  experienceEvidence: string;
  skillReviewStatus: ScreeningChecklistStatus;
  availabilityConfirmed: boolean;
  preferredArrangement: WorkArrangement;
  interestLevel: string;
  compensationDiscussion: string;
  clarificationQuestions: string;
  concerns: string;
  reviewerNotes: string;
  outcome: ScreeningOutcome;
  reviewedBy: string;
}

export type SubmissionStatus =
  | 'Draft'
  | 'Review Pending'
  | 'Ready for Submission'
  | 'Submitted — Demo Record'
  | 'Client Review'
  | 'Interview Requested'
  | 'Further Information Required'
  | 'Not Proceeding'
  | 'Withdrawn';

export interface CandidateSubmission extends RecordBase {
  reference: string;
  clientId: string;
  jobOpeningId: string;
  applicationId: string;
  candidateId: string;
  resumeVersionId?: string;
  profileSummary: string;
  submittedDate: string;
  recruiterId: string;
  clientContactId?: string;
  candidatePermissionRecorded: boolean;
  clientFeedback: string;
  nextFollowUp: string;
  status: SubmissionStatus;
}

export type InterviewType =
  | 'Initial Discussion'
  | 'Technical Interview'
  | 'Role-Based Interview'
  | 'Hiring Manager Interview'
  | 'HR Discussion'
  | 'Assessment Review'
  | 'Final Interview';

export type InterviewStatus =
  | 'Requested'
  | 'Availability Pending'
  | 'Scheduled'
  | 'Rescheduled'
  | 'Recorded Completed'
  | 'Candidate Unavailable'
  | 'Interviewer Unavailable'
  | 'Cancelled';

export interface Interview extends RecordBase {
  reference: string;
  applicationId: string;
  candidateId: string;
  jobOpeningId: string;
  clientId: string;
  round: string;
  type: InterviewType;
  scheduledDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  timezone: string;
  panelId?: string;
  interviewerNames: string[];
  coordinatorId: string;
  locationOrMeetingPlaceholder: string;
  candidateAvailability: 'Confirmed' | 'Pending' | 'Unavailable';
  status: InterviewStatus;
  notes: string;
}

export interface InterviewPanel extends RecordBase {
  reference: string;
  name: string;
  clientId: string;
  department: string;
  jobCategory: string;
  interviewerNames: string[];
  coordinatorId: string;
  availabilityNotes: string;
  responsibilities: string;
  status: 'Active' | 'Inactive';
}

export interface InterviewQuestionTemplate extends RecordBase {
  name: string;
  jobCategory: string;
  interviewRound: string;
  competencies: string[];
  questions: string[];
  reviewerGuidance: string;
}

export interface InterviewFeedback extends RecordBase {
  reference: string;
  interviewId: string;
  applicationId: string;
  candidateId: string;
  interviewerName: string;
  interviewDate: string;
  criteriaNotes: { criterion: string; status: ScreeningChecklistStatus; evidence: string }[];
  recordedEvidence: string;
  roleStrengths: string;
  clarificationRequired: string;
  jobRelatedConcerns: string;
  reviewerComments: string;
  recommendedNextStep: string;
  submittedDate: string;
  reviewState: 'Draft' | 'Submitted' | 'Clarification Requested' | 'Reviewed';
}

export type AssessmentCategory =
  | 'Work Sample'
  | 'Technical Exercise'
  | 'Design Portfolio Review'
  | 'Written Communication Exercise'
  | 'Role-Based Discussion'
  | 'Practical Assignment'
  | 'External Assessment Record — Demo';

export interface Assessment extends RecordBase {
  reference: string;
  applicationId: string;
  candidateId: string;
  jobOpeningId: string;
  category: AssessmentCategory;
  title: string;
  assignedDate: string;
  dueDate: string;
  reviewerName: string;
  evaluationCriteria: string;
  submittedWorkReference: string;
  reviewerEvidence: string;
  status: 'Planned' | 'Assigned — Demo Record' | 'Submission Recorded' | 'Review Pending' | 'Reviewed' | 'Cancelled';
  notes: string;
}

export type HiringDecisionState =
  | 'Review Pending'
  | 'Further Discussion Required'
  | 'Proceed to Offer Review'
  | 'On Hold'
  | 'Not Selected'
  | 'Withdrawn';

export interface HiringDecision extends RecordBase {
  reference: string;
  applicationId: string;
  candidateId: string;
  jobOpeningId: string;
  clientId: string;
  reviewerName: string;
  reviewerRole: string;
  decisionDate: string;
  decisionState: HiringDecisionState;
  jobRelatedExplanation: string;
  evidenceSummary: string;
  missingEvidenceNotes: string;
  anonymousReviewUsed: boolean;
}

export interface OfferApproval extends RecordBase {
  reference: string;
  applicationId: string;
  candidateId: string;
  jobOpeningId: string;
  clientId: string;
  positionTitle: string;
  proposedAnnualCompensationPaise: number;
  employmentType: EmploymentType;
  proposedJoiningDate: string;
  workArrangement: WorkArrangement;
  approvedRangeMinPaise: number;
  approvedRangeMaxPaise: number;
  additionalApprovalReason: string;
  assignedApprover: string;
  approvedAt?: string;
  status: 'Draft' | 'Submitted' | 'Review Pending' | 'Approved' | 'Rejected' | 'Revision Required' | 'Cancelled';
  notes: string;
}

export type OfferStatus =
  | 'Draft'
  | 'Approval Pending'
  | 'Approved'
  | 'Issued — Demo Record'
  | 'Negotiation'
  | 'Recorded Accepted'
  | 'Recorded Declined'
  | 'Expired'
  | 'Withdrawn'
  | 'Joined';

export interface Offer extends RecordBase {
  reference: string;
  version: number;
  candidateId: string;
  applicationId: string;
  clientId: string;
  jobOpeningId: string;
  positionTitle: string;
  department: string;
  employmentType: EmploymentType;
  baseSalaryPaise: number;
  variablePayPaise: number;
  otherAllowancesPaise: number;
  annualCompensationPaise: number;
  proposedJoiningDate: string;
  workLocation: string;
  workArrangement: WorkArrangement;
  validityDate: string;
  approvalId?: string;
  reservesVacancy: boolean;
  status: OfferStatus;
  notes: string;
}

export interface OfferNegotiation extends RecordBase {
  reference: string;
  offerId: string;
  applicationId: string;
  previousVersion: number;
  requestedChange: string;
  candidatePreference: string;
  proposedRevisionPaise: number;
  reviewerName: string;
  reviewDate: string;
  status: 'Requested' | 'Under Review' | 'Revision Prepared' | 'Approved' | 'Rejected' | 'Closed';
  notes: string;
}

export type JoiningStatus =
  | 'Joining Planned'
  | 'Documents Pending'
  | 'Confirmation Pending'
  | 'Rescheduled'
  | 'Recorded Joined'
  | 'No-Show Recorded'
  | 'Withdrawn'
  | 'Cancelled';

export interface JoiningRecord extends RecordBase {
  reference: string;
  candidateId: string;
  applicationId: string;
  jobOpeningId: string;
  offerId: string;
  clientId: string;
  plannedJoiningDate: string;
  actualJoiningDate?: string;
  recruiterId: string;
  clientCoordinator: string;
  checklistCompletedCount: number;
  checklistTotalCount: number;
  followUpDate: string;
  status: JoiningStatus;
  notes: string;
}

export interface OnboardingChecklistItem {
  id: string;
  title: string;
  responsibleReviewer: string;
  dueDate: string;
  completed: boolean;
}

export interface OnboardingRecord extends RecordBase {
  reference: string;
  placementId?: string;
  candidateId: string;
  clientId: string;
  plannedJoiningDate: string;
  coordinatorName: string;
  items: OnboardingChecklistItem[];
  notes: string;
}

export type PlacementStatus =
  | 'Joining Pending'
  | 'Recorded Joined'
  | 'Guarantee Period Active'
  | 'Guarantee Period Completed'
  | 'Replacement Review'
  | 'Closed'
  | 'Cancelled';

export interface Placement extends RecordBase {
  reference: string;
  applicationId: string;
  candidateId: string;
  clientId: string;
  jobOpeningId: string;
  offerId: string;
  joiningId: string;
  agreementId?: string;
  recruiterId: string;
  joiningDate: string;
  annualCompensationPaise: number;
  feeModelSnapshot: FeeModel;
  feePercentageSnapshot: number;
  calculatedFeePaise: number;
  guaranteeStartDate: string;
  guaranteeEndDate: string;
  clientConfirmationRef: string;
  billingStatus: 'Not Eligible' | 'Eligible' | 'Invoiced' | 'Paid' | 'Credited';
  status: PlacementStatus;
  isReplacementForPlacementId?: string;
  notes: string;
}

export type ReplacementStatus =
  | 'Guarantee Active'
  | 'Expiring Soon'
  | 'Expired'
  | 'Replacement Requested'
  | 'Eligibility Review'
  | 'Approved Replacement'
  | 'Replacement In Progress'
  | 'Replacement Recorded'
  | 'Rejected'
  | 'Closed';

export interface ReplacementRequest extends RecordBase {
  reference: string;
  originalPlacementId: string;
  clientId: string;
  agreementId?: string;
  guaranteeStartDate: string;
  guaranteeEndDate: string;
  recordedIssue: string;
  requestDate: string;
  reasonCategory: string;
  reviewedBy?: string;
  reviewNotes: string;
  replacementJobOpeningId?: string;
  replacementPlacementId?: string;
  creditAdjustmentRef?: string;
  status: ReplacementStatus;
}

export type TaskCategory =
  | 'Candidate Follow-up'
  | 'Client Follow-up'
  | 'Job Requirement Clarification'
  | 'Resume Review'
  | 'Interview Coordination'
  | 'Feedback Collection'
  | 'Offer Discussion'
  | 'Joining Confirmation'
  | 'Replacement Review'
  | 'Invoice Follow-up';

export interface RecruiterTask extends RecordBase {
  reference: string;
  title: string;
  category: TaskCategory;
  recruiterId: string;
  clientId?: string;
  jobOpeningId?: string;
  applicationId?: string;
  dueDate: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  status: 'Pending' | 'In Progress' | 'Waiting' | 'Completed' | 'Rescheduled' | 'Cancelled';
  notes: string;
}

export interface TimesheetEntry extends RecordBase {
  reference: string;
  recruiterId: string;
  date: string;
  clientId?: string;
  projectId?: string;
  jobOpeningId?: string;
  category: string;
  durationMinutes: number;
  description: string;
  billable: boolean;
  approvalState: 'Draft' | 'Submitted' | 'Approved' | 'Returned';
}

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitAmountPaise: number;
  discountPaise: number;
  taxRatePercent: number;
}

export type InvoiceStatus =
  | 'Draft'
  | 'Issued'
  | 'Unpaid'
  | 'Partially Paid'
  | 'Paid'
  | 'Overdue'
  | 'Voided';

export interface Invoice extends RecordBase {
  reference: string;
  clientId: string;
  agreementId?: string;
  placementId?: string;
  projectId?: string;
  billingTriggerRef: string;
  invoiceDate: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotalPaise: number;
  discountTotalPaise: number;
  taxTotalPaise: number;
  roundOffPaise: number;
  totalPaise: number;
  creditNotePaise: number;
  paidPaise: number;
  status: InvoiceStatus;
  paymentTermsDays: number;
  notes: string;
}

export type PaymentMethod = 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque' | 'Card' | 'Other';

export interface PaymentAllocation {
  invoiceId: string;
  amountPaise: number;
}

export interface ClientPayment extends RecordBase {
  reference: string;
  clientId: string;
  paymentDate: string;
  amountPaise: number;
  method: PaymentMethod;
  allocations: PaymentAllocation[];
  unallocatedPaise: number;
  transactionRef: string;
  recordedBy: string;
  reversed?: boolean;
  notes: string;
}

export interface Expense extends RecordBase {
  reference: string;
  expenseDate: string;
  category:
    | 'Recruitment Advertisement'
    | 'Job Portal Subscription Record'
    | 'Recruitment Event'
    | 'Candidate Coordination'
    | 'Assessment Vendor'
    | 'Recruitment Partner Fee'
    | 'Recruiter Travel'
    | 'Office Expenses'
    | 'Employee Reimbursements'
    | 'Administrative Costs';
  amountPaise: number;
  clientId?: string;
  projectId?: string;
  jobOpeningId?: string;
  recruiterId?: string;
  vendorId?: string;
  receiptRef: string;
  approvalStatus: 'Draft' | 'Pending' | 'Approved' | 'Posted' | 'Rejected';
  notes: string;
}

export interface Vendor extends RecordBase {
  reference: string;
  name: string;
  category:
    | 'Job Portal Service Provider'
    | 'Recruitment Partner'
    | 'Assessment Service Provider'
    | 'Recruitment Event Coordinator'
    | 'Office Service Provider'
    | 'Software Subscription Provider';
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  paymentTermsDays: number;
  taxReference: string;
  status: 'Active' | 'Inactive';
  notes: string;
}

export interface VendorPayment extends RecordBase {
  reference: string;
  vendorId: string;
  paymentDate: string;
  amountPaise: number;
  method: PaymentMethod;
  expenseId?: string;
  transactionRef: string;
  status: 'Recorded' | 'Partial' | 'Advance' | 'Reversed';
  notes: string;
}

export interface DocumentRecord extends RecordBase {
  reference: string;
  title: string;
  category: string;
  relatedEntityType: string;
  relatedEntityId?: string;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  version: string;
  uploadedBy: string;
  notes: string;
}

export interface NotificationItem extends RecordBase {
  dedupKey: string;
  title: string;
  message: string;
  category:
    | 'Leads'
    | 'Agreements'
    | 'Requisitions'
    | 'Jobs'
    | 'Candidates'
    | 'Interviews'
    | 'Offers'
    | 'Joining'
    | 'Replacements'
    | 'Finance'
    | 'Tasks';
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  relatedRoute?: string;
  read: boolean;
  dismissed: boolean;
}

export interface ActivityLog extends RecordBase {
  timestamp: string;
  simulatedUser: string;
  module: string;
  action: string;
  relatedEntityType: string;
  relatedEntityId?: string;
  description: string;
}

export interface ApplicationSettings {
  id: 'default';
  agencyName: string;
  workspaceMode: 'agency' | 'corporate';
  email: string;
  phone: string;
  address: string;
  website: string;
  taxReference: string;
  currency: 'INR';
  defaultPaymentTermsDays: number;
  defaultTaxRatePercent: number;
  defaultReplacementPeriodDays: number;
  defaultOfferValidityDays: number;
  defaultInterviewDurationMinutes: number;
  anonymousReviewMode: boolean;
  requireRequisitionApproval: boolean;
  requireOfferApproval: boolean;
  allowVacancyReservationOnOffer: boolean;
  dateFormat: string;
  timezone: string;
  updatedAt: string;
}
