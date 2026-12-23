import Dexie, { type Table } from 'dexie';
import type {
  ActivityLog,
  ApplicationSettings,
  Assessment,
  Branch,
  Candidate,
  CandidateApplication,
  CandidateSourceRecord,
  CandidateSubmission,
  Client,
  ClientContact,
  ClientPayment,
  DocumentRecord,
  Expense,
  HiringDecision,
  HiringDepartment,
  Interview,
  InterviewFeedback,
  InterviewPanel,
  Invoice,
  JobDescriptionTemplate,
  JobOpening,
  JobRequisition,
  JoiningRecord,
  NotificationItem,
  NumberSequence,
  NumberSequenceKey,
  Offer,
  OfferApproval,
  OfferNegotiation,
  OnboardingRecord,
  Placement,
  Recruiter,
  RecruiterTask,
  RecruitmentAgreement,
  RecruitmentLead,
  RecruitmentProject,
  RecruitmentProposal,
  RecruitmentTeam,
  ReplacementRequest,
  ResumeVersion,
  ScreeningRecord,
  TalentPool,
  TimesheetEntry,
  Vendor,
  VendorPayment,
} from '@/types/entities';
import { nowISO, uid } from '@/utils/format';

export class LeoTalentBridgeDB extends Dexie {
  numberSequences!: Table<NumberSequence, NumberSequenceKey>;
  settings!: Table<ApplicationSettings, 'default'>;
  branches!: Table<Branch, string>;
  teams!: Table<RecruitmentTeam, string>;
  recruiters!: Table<Recruiter, string>;
  leads!: Table<RecruitmentLead, string>;
  clients!: Table<Client, string>;
  clientContacts!: Table<ClientContact, string>;
  proposals!: Table<RecruitmentProposal, string>;
  agreements!: Table<RecruitmentAgreement, string>;
  departments!: Table<HiringDepartment, string>;
  requisitions!: Table<JobRequisition, string>;
  jobOpenings!: Table<JobOpening, string>;
  jdTemplates!: Table<JobDescriptionTemplate, string>;
  projects!: Table<RecruitmentProject, string>;
  candidates!: Table<Candidate, string>;
  resumes!: Table<ResumeVersion, string>;
  talentPools!: Table<TalentPool, string>;
  sourceRecords!: Table<CandidateSourceRecord, string>;
  applications!: Table<CandidateApplication, string>;
  screenings!: Table<ScreeningRecord, string>;
  submissions!: Table<CandidateSubmission, string>;
  interviews!: Table<Interview, string>;
  interviewPanels!: Table<InterviewPanel, string>;
  feedbacks!: Table<InterviewFeedback, string>;
  assessments!: Table<Assessment, string>;
  hiringDecisions!: Table<HiringDecision, string>;
  offerApprovals!: Table<OfferApproval, string>;
  offers!: Table<Offer, string>;
  offerNegotiations!: Table<OfferNegotiation, string>;
  joiningRecords!: Table<JoiningRecord, string>;
  onboardingRecords!: Table<OnboardingRecord, string>;
  placements!: Table<Placement, string>;
  replacements!: Table<ReplacementRequest, string>;
  tasks!: Table<RecruiterTask, string>;
  timesheets!: Table<TimesheetEntry, string>;
  invoices!: Table<Invoice, string>;
  payments!: Table<ClientPayment, string>;
  expenses!: Table<Expense, string>;
  vendors!: Table<Vendor, string>;
  vendorPayments!: Table<VendorPayment, string>;
  documents!: Table<DocumentRecord, string>;
  notifications!: Table<NotificationItem, string>;
  activityLogs!: Table<ActivityLog, string>;

  constructor() {
    super('LeoTalentBridgeDB');
    this.version(1).stores({
      numberSequences: 'key',
      settings: 'id',
      branches: 'id, &code, city',
      teams: 'id, &reference, branchId, status',
      recruiters: 'id, &reference, branchId, teamId, availability',
      leads: 'id, &reference, status, assignedExecutiveId, followUpDate',
      clients: 'id, &reference, companyName, industry, branchId, agreementStatus, archived',
      clientContacts: 'id, &reference, clientId, role',
      proposals: 'id, &reference, clientId, leadId, status',
      agreements: 'id, &reference, clientId, proposalId, status, endDate',
      departments: 'id, &reference, clientId, code',
      requisitions: 'id, &reference, clientId, departmentId, status',
      jobOpenings: 'id, &reference, clientId, departmentId, requisitionId, projectId, status, branchId',
      jdTemplates: 'id, &reference, category, status',
      projects: 'id, &reference, clientId, agreementId, status',
      candidates: 'id, &reference, fullName, city, assignedRecruiterId, permissionState, profileStatus, source',
      resumes: 'id, &reference, candidateId, status',
      talentPools: 'id, &reference, assignedRecruiterId, status',
      sourceRecords: 'id, &reference, candidateId, sourceCategory, applicationId',
      applications: 'id, &reference, candidateId, jobOpeningId, clientId, stage, assignedRecruiterId, [candidateId+jobOpeningId]',
      screenings: 'id, &reference, candidateId, applicationId, jobOpeningId, outcome',
      submissions: 'id, &reference, clientId, jobOpeningId, applicationId, candidateId, status',
      interviews: 'id, &reference, applicationId, candidateId, jobOpeningId, clientId, scheduledDate, status',
      interviewPanels: 'id, &reference, clientId, status',
      feedbacks: 'id, &reference, interviewId, applicationId, candidateId, reviewState',
      assessments: 'id, &reference, applicationId, candidateId, jobOpeningId, status',
      hiringDecisions: 'id, &reference, applicationId, candidateId, jobOpeningId, decisionState',
      offerApprovals: 'id, &reference, applicationId, candidateId, jobOpeningId, status',
      offers: 'id, &reference, applicationId, candidateId, jobOpeningId, clientId, status, validityDate',
      offerNegotiations: 'id, &reference, offerId, applicationId, status',
      joiningRecords: 'id, &reference, applicationId, candidateId, jobOpeningId, offerId, status, plannedJoiningDate',
      onboardingRecords: 'id, &reference, placementId, candidateId, clientId',
      placements: 'id, &reference, applicationId, candidateId, clientId, jobOpeningId, offerId, joiningId, billingStatus, status',
      replacements: 'id, &reference, originalPlacementId, clientId, status',
      tasks: 'id, &reference, recruiterId, clientId, jobOpeningId, applicationId, dueDate, status, priority',
      timesheets: 'id, &reference, recruiterId, date, clientId, projectId, approvalState',
      invoices: 'id, &reference, clientId, placementId, projectId, dueDate, status',
      payments: 'id, &reference, clientId, paymentDate',
      expenses: 'id, &reference, expenseDate, category, clientId, projectId, vendorId, approvalStatus',
      vendors: 'id, &reference, category, status',
      vendorPayments: 'id, &reference, vendorId, expenseId, paymentDate',
      documents: 'id, &reference, category, relatedEntityType, relatedEntityId',
      notifications: 'id, &dedupKey, category, priority, read, dismissed',
      activityLogs: 'id, timestamp, module, relatedEntityType, relatedEntityId',
    });
  }
}

export const db = new LeoTalentBridgeDB();

/** Generate a persistent unique reference number inside a transaction-safe helper. */
export async function nextReference(key: NumberSequenceKey): Promise<string> {
  return db.transaction('rw', db.numberSequences, async () => {
    const existing = await db.numberSequences.get(key);
    const seq: NumberSequence = existing ?? {
      key,
      prefix: `LEO-${key}`,
      nextValue: 1,
    };
    const formatted = `${seq.prefix}-${String(seq.nextValue).padStart(4, '0')}`;
    await db.numberSequences.put({ ...seq, nextValue: seq.nextValue + 1 });
    return formatted;
  });
}

export async function logActivity(params: {
  simulatedUser: string;
  module: string;
  action: string;
  relatedEntityType: string;
  relatedEntityId?: string;
  description: string;
}): Promise<void> {
  const ts = nowISO();
  await db.activityLogs.add({
    id: uid(),
    timestamp: ts,
    createdAt: ts,
    updatedAt: ts,
    ...params,
  });
}

export const DEFAULT_SETTINGS: ApplicationSettings = {
  id: 'default',
  agencyName: 'LEO TalentBridge Staffing & Recruitment Services',
  workspaceMode: 'agency',
  email: 'operations@example.com',
  phone: '+91 422 000 0000 (Demo)',
  address: 'Coimbatore, Tamil Nadu, India (Fictional Demo Office)',
  website: 'https://www.legendaryone.in/',
  taxReference: '33DEMO0000A1Z5',
  currency: 'INR',
  defaultPaymentTermsDays: 30,
  defaultTaxRatePercent: 18,
  defaultReplacementPeriodDays: 90,
  defaultOfferValidityDays: 14,
  defaultInterviewDurationMinutes: 45,
  anonymousReviewMode: false,
  requireRequisitionApproval: true,
  requireOfferApproval: true,
  allowVacancyReservationOnOffer: true,
  dateFormat: 'dd MMM yyyy',
  timezone: 'Asia/Kolkata',
  updatedAt: new Date().toISOString(),
};
