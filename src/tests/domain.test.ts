import { describe, it, expect, beforeEach } from 'vitest';
import {
  calculateAverageTimeToFillDays,
  calculateInvoiceOutstandingPaise,
  calculateInvoiceTotals,
  calculateJoiningRate,
  calculateOfferAcceptanceRate,
  calculatePlacementFeePaise,
  calculateProfitabilitySummary,
  calculateRecruitmentFunnel,
  calculateVacancyBreakdown,
  findInterviewConflicts,
  getAgingBucket,
} from '@/domain/calculations';
import { escapeCSV, escapeSpreadsheetCell, formatINR } from '@/utils/format';
import { db, nextReference } from '@/database/db';
import { runFullSeed } from '@/database/seed';
import {
  convertLeadToClient,
  convertRequisitionToJobOpening,
  createCandidateApplication,
  generateInvoiceFromPlacement,
  recordClientPayment,
  transitionApplicationStage,
  validateAndRestoreBackupJSON,
} from '@/database/workflows';

describe('Domain Calculations', () => {
  it('calculates vacancy breakdown accurately with offer reservations and fills', () => {
    const res = calculateVacancyBreakdown(
      { id: 'j1', approvedVacancies: 5, cancelledVacancies: 1 },
      [
        { jobOpeningId: 'j1', status: 'Recorded Accepted', reservesVacancy: true },
        { jobOpeningId: 'j1', status: 'Recorded Declined', reservesVacancy: true },
      ],
      [{ jobOpeningId: 'j1', status: 'Guarantee Period Active' }]
    );
    expect(res.effectiveCapacity).toBe(4);
    expect(res.filled).toBe(1);
    expect(res.reservedByOffers).toBe(1);
    expect(res.remaining).toBe(2);
  });

  it('calculates placement fees in integer paise for fixed and percentage models', () => {
    expect(
      calculatePlacementFeePaise({
        feeModel: 'Fixed Placement Fee',
        annualCompensationPaise: 50000000,
        fixedFeePaise: 2000000,
      })
    ).toBe(2000000);

    expect(
      calculatePlacementFeePaise({
        feeModel: 'Percentage of Annual Compensation',
        annualCompensationPaise: 60000000, // ₹6,00,000
        feePercentage: 8,
      })
    ).toBe(4800000); // ₹48,000
  });

  it('calculates invoice totals, discounts, GST tax, and round-off in integer paise', () => {
    const totals = calculateInvoiceTotals([
      {
        description: 'Placement Fee',
        quantity: 1,
        unitAmountPaise: 2000000, // ₹20,000
        discountPaise: 0,
        taxRatePercent: 18,
      },
    ]);
    expect(totals.subtotalPaise).toBe(2000000);
    expect(totals.taxTotalPaise).toBe(360000);
    expect(totals.totalPaise).toBe(2360000);
  });

  it('calculates outstanding balance and aging buckets', () => {
    expect(
      calculateInvoiceOutstandingPaise({
        totalPaise: 100000,
        creditNotePaise: 10000,
        paidPaise: 40000,
        status: 'Partially Paid',
      })
    ).toBe(50000);
    expect(getAgingBucket('2026-12-01', new Date('2026-12-20')).bucket).toBe('1–30 Days');
    expect(getAgingBucket('2026-12-30', new Date('2026-12-20')).bucket).toBe('Not Due');
  });

  it('excludes pending offers from offer acceptance rate denominator', () => {
    const rate = calculateOfferAcceptanceRate([
      { status: 'Recorded Accepted' },
      { status: 'Joined' },
      { status: 'Recorded Declined' },
      { status: 'Issued — Demo Record' },
    ]);
    expect(rate).toBeCloseTo((2 / 3) * 100, 1);
    expect(calculateOfferAcceptanceRate([{ status: 'Approval Pending' }])).toBeNull();
  });

  it('calculates joining rate and average time-to-fill safely', () => {
    expect(calculateJoiningRate([{ status: 'Joined' }, { status: 'Recorded Accepted' }])).toBe(50);
    expect(calculateJoiningRate([])).toBeNull();
    expect(
      calculateAverageTimeToFillDays(
        [{ jobOpeningId: 'j1', joiningDate: '2026-12-21' }],
        [{ id: 'j1', startDate: '2026-12-01' }]
      )
    ).toBe(20);
  });

  it('detects candidate and interviewer interview overlaps', () => {
    const existing = [
      {
        id: 'iv-1',
        candidateId: 'c1',
        scheduledDate: '2026-12-25',
        startTime: '10:00',
        endTime: '11:00',
        interviewerNames: ['Senthil'],
        status: 'Scheduled',
      } as any,
    ];
    const conflict = findInterviewConflicts(
      {
        id: 'iv-2',
        candidateId: 'c1',
        scheduledDate: '2026-12-25',
        startTime: '10:30',
        endTime: '11:30',
        interviewerNames: ['Senthil'],
      },
      existing
    );
    expect(conflict.candidateConflict?.id).toBe('iv-1');
    expect(conflict.interviewerConflict?.id).toBe('iv-1');
  });

  it('computes recruitment funnel from stage history', () => {
    const funnel = calculateRecruitmentFunnel([
      { stage: 'Joined', stageHistory: [{ fromStage: null, toStage: 'Applied', changedAt: '', changedBy: '' }] } as any,
      { stage: 'Applied', stageHistory: [{ fromStage: null, toStage: 'Applied', changedAt: '', changedBy: '' }] } as any,
    ]);
    expect(funnel[0].count).toBe(2);
    expect(funnel[5].count).toBe(1);
  });

  it('calculates profitability without double-counting candidate compensation', () => {
    const res = calculateProfitabilitySummary({
      invoices: [{ totalPaise: 5000000, creditNotePaise: 0, paidPaise: 3000000, status: 'Partially Paid' } as any],
      expenses: [{ amountPaise: 500000, approvalStatus: 'Posted' } as any],
      timesheets: [{ recruiterId: 'r1', durationMinutes: 120, approvalState: 'Approved' } as any],
      recruiters: [{ id: 'r1', hourlyCostPaise: 50000 } as any],
    });
    expect(res.netRevenuePaise).toBe(5000000);
    expect(res.directExpensesPaise).toBe(500000);
    expect(res.internalLabourCostPaise).toBe(100000);
    expect(res.grossContributionPaise).toBe(4400000);
  });

  it('escapes spreadsheet formula injection characters', () => {
    expect(escapeSpreadsheetCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escapeCSV('+cmd')).toBe("'+cmd");
    expect(formatINR(2500000)).toContain('25,000');
  });
});

describe('IndexedDB Workflows', () => {
  beforeEach(async () => {
    await db.transaction('rw', db.tables, async () => {
      for (const tbl of db.tables) await tbl.clear();
    });
    await runFullSeed();
  });

  it('generates unique sequential reference numbers', async () => {
    const r1 = await nextReference('CAN');
    const r2 = await nextReference('CAN');
    expect(r1).not.toBe(r2);
    expect(r1).toMatch(/^LEO-CAN-\d{4}$/);
  });

  it('prevents duplicate candidate applications and respects withdrawal', async () => {
    const app = await db.applications.toCollection().first();
    expect(app).toBeTruthy();
    await expect(
      createCandidateApplication({
        candidateId: app!.candidateId,
        jobOpeningId: app!.jobOpeningId,
        assignedRecruiterId: 'rec-00001',
        actorName: 'Tester',
      })
    ).rejects.toThrow(/Duplicate application/);

    await db.candidates.update(app!.candidateId, { permissionState: 'Withdrawn' });
    await expect(
      createCandidateApplication({
        candidateId: app!.candidateId,
        jobOpeningId: 'job-00080',
        assignedRecruiterId: 'rec-00001',
        actorName: 'Tester',
      })
    ).rejects.toThrow(/Withdrawn/);
  });

  it('converts a lead to client and rejects invalid backup JSON', async () => {
    const lead = await db.leads.filter((l) => !l.convertedClientId).first();
    expect(lead).toBeTruthy();
    const cli = await convertLeadToClient(lead!.id, 'Tester');
    expect(cli.companyName).toBe(lead!.companyName);

    await expect(validateAndRestoreBackupJSON('{invalid', 'Tester')).rejects.toThrow(/Invalid JSON/);
    const countAfter = await db.clients.count();
    expect(countAfter).toBeGreaterThan(45);
  });

  it('blocks unapproved requisition conversion and duplicate placement invoicing', async () => {
    const req = await db.requisitions.filter((r) => r.status === 'Under Review').first();
    expect(req).toBeTruthy();
    await expect(convertRequisitionToJobOpening(req!.id, 'Tester')).rejects.toThrow(/approved/);

    const invoicedPlc = await db.placements.filter((p) => p.billingStatus === 'Invoiced').first();
    expect(invoicedPlc).toBeTruthy();
    await expect(generateInvoiceFromPlacement(invoicedPlc!.id, 'Tester')).rejects.toThrow(/Duplicate placement billing/);
  });

  it('cancels pending interviews on candidate withdrawal and records valid payment', async () => {
    const iv = await db.interviews.filter((x) => x.status === 'Scheduled').first();
    expect(iv).toBeTruthy();
    await transitionApplicationStage({
      applicationId: iv!.applicationId,
      toStage: 'Withdrawn',
      actorName: 'Tester',
    });
    const updatedIv = await db.interviews.get(iv!.id);
    expect(updatedIv?.status).toBe('Cancelled');

    const unpaid = await db.invoices.filter((i) => i.status === 'Issued' || i.status === 'Overdue').first();
    expect(unpaid).toBeTruthy();
    const pay = await recordClientPayment({
      clientId: unpaid!.clientId,
      invoiceId: unpaid!.id,
      amountPaise: 10000,
      method: 'UPI',
      transactionRef: 'TEST-1',
      actorName: 'Tester',
    });
    expect(pay.reference).toMatch(/^LEO-PAY-/);
  });
});
