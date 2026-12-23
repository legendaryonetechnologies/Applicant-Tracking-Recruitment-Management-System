import { differenceInCalendarDays, parseISO, isValid } from 'date-fns';
import type {
  ApplicationStage,
  CandidateApplication,
  Expense,
  FeeModel,
  Interview,
  Invoice,
  InvoiceItem,
  JobOpening,
  Offer,
  Placement,
  Recruiter,
  TimesheetEntry,
} from '@/types/entities';

export interface VacancyBreakdown {
  approved: number;
  cancelled: number;
  reservedByOffers: number;
  filled: number;
  remaining: number;
  effectiveCapacity: number;
}

const RESERVING_OFFER_STATUSES = new Set([
  'Approved',
  'Issued — Demo Record',
  'Negotiation',
  'Recorded Accepted',
]);

export function calculateVacancyBreakdown(
  job: Pick<JobOpening, 'id' | 'approvedVacancies' | 'cancelledVacancies'>,
  offers: Pick<Offer, 'jobOpeningId' | 'status' | 'reservesVacancy'>[],
  placements: Pick<Placement, 'jobOpeningId' | 'status'>[]
): VacancyBreakdown {
  const approved = Math.max(0, job.approvedVacancies || 0);
  const cancelled = Math.min(approved, Math.max(0, job.cancelledVacancies || 0));
  const effectiveCapacity = Math.max(0, approved - cancelled);

  const filled = placements.filter(
    (p) =>
      p.jobOpeningId === job.id &&
      p.status !== 'Cancelled' &&
      p.status !== 'Joining Pending'
  ).length;

  const reservedByOffers = offers.filter(
    (o) =>
      o.jobOpeningId === job.id &&
      o.reservesVacancy &&
      RESERVING_OFFER_STATUSES.has(o.status)
  ).length;

  const remaining = Math.max(0, effectiveCapacity - filled - reservedByOffers);
  return { approved, cancelled, reservedByOffers, filled, remaining, effectiveCapacity };
}

/** Calculate placement fee in integer paise from an agreement snapshot. */
export function calculatePlacementFeePaise(params: {
  feeModel: FeeModel;
  annualCompensationPaise: number;
  fixedFeePaise?: number;
  feePercentage?: number;
}): number {
  const { feeModel, annualCompensationPaise, fixedFeePaise = 0, feePercentage = 0 } = params;
  if (feeModel === 'Percentage of Annual Compensation') {
    const safeComp = Math.max(0, annualCompensationPaise || 0);
    const safePct = Math.max(0, feePercentage || 0);
    return Math.round((safeComp * safePct) / 100);
  }
  return Math.max(0, Math.round(fixedFeePaise || 0));
}

/** Calculate invoice totals in integer paise. */
export function calculateInvoiceTotals(items: InvoiceItem[]): {
  subtotalPaise: number;
  discountTotalPaise: number;
  taxTotalPaise: number;
  roundOffPaise: number;
  totalPaise: number;
} {
  let subtotalPaise = 0;
  let discountTotalPaise = 0;
  let taxTotalPaise = 0;

  for (const item of items) {
    const lineSub = Math.round(Math.max(0, item.quantity) * Math.max(0, item.unitAmountPaise));
    const lineDisc = Math.min(lineSub, Math.round(Math.max(0, item.discountPaise)));
    const taxable = Math.max(0, lineSub - lineDisc);
    const lineTax = Math.round((taxable * Math.max(0, item.taxRatePercent)) / 100);
    subtotalPaise += lineSub;
    discountTotalPaise += lineDisc;
    taxTotalPaise += lineTax;
  }

  const rawTotal = subtotalPaise - discountTotalPaise + taxTotalPaise;
  // Round to nearest whole rupee (100 paise)
  const rounded = Math.round(rawTotal / 100) * 100;
  const roundOffPaise = rounded - rawTotal;

  return {
    subtotalPaise,
    discountTotalPaise,
    taxTotalPaise,
    roundOffPaise,
    totalPaise: rounded,
  };
}

export function calculateInvoiceOutstandingPaise(
  invoice: Pick<Invoice, 'totalPaise' | 'creditNotePaise' | 'paidPaise' | 'status'>
): number {
  if (invoice.status === 'Voided' || invoice.status === 'Draft') return 0;
  return Math.max(0, invoice.totalPaise - invoice.creditNotePaise - invoice.paidPaise);
}

export type AgingBucket = 'Not Due' | '1–30 Days' | '31–60 Days' | '61–90 Days' | 'More Than 90 Days';

export function getAgingBucket(dueDateIso: string, referenceDate = new Date()): {
  overdueDays: number;
  bucket: AgingBucket;
} {
  const due = parseISO(dueDateIso);
  if (!isValid(due)) return { overdueDays: 0, bucket: 'Not Due' };
  const diff = differenceInCalendarDays(referenceDate, due);
  if (diff <= 0) return { overdueDays: 0, bucket: 'Not Due' };
  if (diff <= 30) return { overdueDays: diff, bucket: '1–30 Days' };
  if (diff <= 60) return { overdueDays: diff, bucket: '31–60 Days' };
  if (diff <= 90) return { overdueDays: diff, bucket: '61–90 Days' };
  return { overdueDays: diff, bucket: 'More Than 90 Days' };
}

/** Offer acceptance rate over resolved eligible offers only (excludes unexpired pending). */
export function calculateOfferAcceptanceRate(offers: Pick<Offer, 'status'>[]): number | null {
  const accepted = offers.filter((o) => o.status === 'Recorded Accepted' || o.status === 'Joined').length;
  const declined = offers.filter((o) => o.status === 'Recorded Declined').length;
  const denominator = accepted + declined;
  if (denominator === 0) return null;
  return (accepted / denominator) * 100;
}

/** Joining rate over eligible accepted offers. */
export function calculateJoiningRate(offers: Pick<Offer, 'status'>[]): number | null {
  const joined = offers.filter((o) => o.status === 'Joined').length;
  const acceptedPool = offers.filter((o) => o.status === 'Recorded Accepted' || o.status === 'Joined').length;
  if (acceptedPool === 0) return null;
  return (joined / acceptedPool) * 100;
}

/** Average time-to-fill in calendar days from opening startDate to placement joiningDate. */
export function calculateAverageTimeToFillDays(
  placements: Pick<Placement, 'jobOpeningId' | 'joiningDate'>[],
  jobs: Pick<JobOpening, 'id' | 'startDate'>[]
): number | null {
  const jobMap = new Map(jobs.map((j) => [j.id, j]));
  const diffs: number[] = [];
  for (const p of placements) {
    const job = jobMap.get(p.jobOpeningId);
    if (!job) continue;
    const s = parseISO(job.startDate);
    const e = parseISO(p.joiningDate);
    if (isValid(s) && isValid(e)) {
      const d = differenceInCalendarDays(e, s);
      if (d >= 0) diffs.push(d);
    }
  }
  if (diffs.length === 0) return null;
  return diffs.reduce((acc, v) => acc + v, 0) / diffs.length;
}

const STAGE_ORDER: Record<ApplicationStage, number> = {
  Applied: 1,
  'Screening Pending': 2,
  'Screening Recorded': 2,
  'Submitted to Client — Demo': 3,
  'Interview Scheduled': 4,
  'Interview Review': 4,
  'Assessment Pending': 4,
  'Decision Pending': 4,
  'Offer Pending': 5,
  'Offer Recorded': 5,
  'Offer Accepted': 5,
  'Joining Pending': 5,
  Joined: 6,
  Withdrawn: 0,
  'Not Selected': 0,
  'On Hold': 0,
};

export interface FunnelStep {
  stage: string;
  count: number;
  conversionFromPrevious: number | null;
}

/** Cohort-consistent funnel calculation using recorded stages and stageHistory. */
export function calculateRecruitmentFunnel(applications: CandidateApplication[]): FunnelStep[] {
  const reached = (app: CandidateApplication, minRank: number): boolean => {
    if (STAGE_ORDER[app.stage] >= minRank) return true;
    return app.stageHistory.some((h) => STAGE_ORDER[h.toStage] >= minRank);
  };

  const steps = [
    { stage: 'Applied', count: applications.length },
    { stage: 'Screening', count: applications.filter((a) => reached(a, 2)).length },
    { stage: 'Submitted', count: applications.filter((a) => reached(a, 3)).length },
    { stage: 'Interview', count: applications.filter((a) => reached(a, 4)).length },
    { stage: 'Offer', count: applications.filter((a) => reached(a, 5)).length },
    { stage: 'Joined', count: applications.filter((a) => reached(a, 6)).length },
  ];

  return steps.map((step, idx) => {
    if (idx === 0) return { ...step, conversionFromPrevious: step.count > 0 ? 100 : null };
    const prev = steps[idx - 1].count;
    return {
      ...step,
      conversionFromPrevious: prev > 0 ? (step.count / prev) * 100 : null,
    };
  });
}

function toMinutes(timeHHMM: string): number {
  const [h, m] = timeHHMM.split(':').map((x) => Number(x) || 0);
  return h * 60 + m;
}

/** Detect candidate or interviewer scheduling overlaps on the same date. */
export function findInterviewConflicts(
  candidate: Pick<Interview, 'id' | 'candidateId' | 'scheduledDate' | 'startTime' | 'endTime' | 'interviewerNames'>,
  existing: Interview[]
): { candidateConflict: Interview | null; interviewerConflict: Interview | null } {
  const newStart = toMinutes(candidate.startTime);
  const newEnd = toMinutes(candidate.endTime);

  let candidateConflict: Interview | null = null;
  let interviewerConflict: Interview | null = null;

  for (const iv of existing) {
    if (iv.id === candidate.id) continue;
    if (iv.status === 'Cancelled' || iv.status === 'Candidate Unavailable' || iv.status === 'Interviewer Unavailable') {
      continue;
    }
    if (iv.scheduledDate !== candidate.scheduledDate) continue;
    const s = toMinutes(iv.startTime);
    const e = toMinutes(iv.endTime);
    const overlaps = newStart < e && s < newEnd;
    if (!overlaps) continue;

    if (!candidateConflict && iv.candidateId === candidate.candidateId) {
      candidateConflict = iv;
    }
    if (
      !interviewerConflict &&
      iv.interviewerNames.some((n) => candidate.interviewerNames.includes(n))
    ) {
      interviewerConflict = iv;
    }
  }

  return { candidateConflict, interviewerConflict };
}

/** Recruitment profitability (agency revenue vs expenses vs approved recruiter time cost). */
export function calculateProfitabilitySummary(params: {
  invoices: Invoice[];
  expenses: Expense[];
  timesheets: TimesheetEntry[];
  recruiters: Recruiter[];
}): {
  invoicedRevenuePaise: number;
  creditAdjustmentsPaise: number;
  netRevenuePaise: number;
  collectionsPaise: number;
  outstandingPaise: number;
  directExpensesPaise: number;
  internalLabourCostPaise: number;
  grossContributionPaise: number;
} {
  const postedInvoices = params.invoices.filter((i) => i.status !== 'Draft' && i.status !== 'Voided');
  const invoicedRevenuePaise = postedInvoices.reduce((s, i) => s + i.totalPaise, 0);
  const creditAdjustmentsPaise = postedInvoices.reduce((s, i) => s + i.creditNotePaise, 0);
  const collectionsPaise = postedInvoices.reduce((s, i) => s + i.paidPaise, 0);
  const outstandingPaise = postedInvoices.reduce(
    (s, i) => s + calculateInvoiceOutstandingPaise(i),
    0
  );
  const netRevenuePaise = invoicedRevenuePaise - creditAdjustmentsPaise;

  const directExpensesPaise = params.expenses
    .filter((e) => e.approvalStatus === 'Posted' || e.approvalStatus === 'Approved')
    .reduce((s, e) => s + e.amountPaise, 0);

  const recMap = new Map(params.recruiters.map((r) => [r.id, r]));
  const internalLabourCostPaise = params.timesheets
    .filter((t) => t.approvalState === 'Approved')
    .reduce((s, t) => {
      const rec = recMap.get(t.recruiterId);
      const hourlyCost = rec?.hourlyCostPaise ?? 0;
      return s + Math.round((t.durationMinutes / 60) * hourlyCost);
    }, 0);

  const grossContributionPaise = netRevenuePaise - directExpensesPaise - internalLabourCostPaise;

  return {
    invoicedRevenuePaise,
    creditAdjustmentsPaise,
    netRevenuePaise,
    collectionsPaise,
    outstandingPaise,
    directExpensesPaise,
    internalLabourCostPaise,
    grossContributionPaise,
  };
}
