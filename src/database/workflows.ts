import { addDays, format } from 'date-fns';
import { db, logActivity, nextReference } from './db';
import { runFullSeed } from './seed';
import { calculateInvoiceTotals, calculatePlacementFeePaise } from '@/domain/calculations';
import type {
  ApplicationStage,
  CandidateApplication,
  Client,
  ClientPayment,
  Invoice,
  JobOpening,
  PaymentMethod,
  Placement,
} from '@/types/entities';
import { nowISO, todayISO, uid } from '@/utils/format';

/** Workflow 1: Convert Recruitment Lead → Client Company */
export async function convertLeadToClient(leadId: string, actorName: string): Promise<Client> {
  const lead = await db.leads.get(leadId);
  if (!lead) throw new Error('Recruitment lead not found.');
  if (lead.convertedClientId) throw new Error('This lead has already been converted to a client.');

  const branches = await db.branches.toArray();
  const ref = await nextReference('CLI');
  const ts = nowISO();
  const client: Client = {
    id: uid(),
    reference: ref,
    companyName: lead.companyName,
    industry: 'IT Company',
    description: lead.requirement,
    contactPerson: lead.contactPerson,
    phone: lead.phone,
    email: lead.email,
    address: lead.location,
    city: lead.location,
    state: 'Tamil Nadu',
    website: `https://${lead.companyName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14)}.example.com`,
    taxReference: '33DEMO0000A1Z5',
    paymentTermsDays: 30,
    accountManagerId: lead.assignedExecutiveId,
    agreementStatus: 'Pending',
    branchId: branches[0]?.id ?? 'br-00001',
    notes: `Converted from lead ${lead.reference}.`,
    createdAt: ts,
    updatedAt: ts,
  };

  await db.transaction('rw', [db.clients, db.leads, db.activityLogs], async () => {
    await db.clients.add(client);
    await db.leads.update(lead.id, {
      status: 'Won',
      convertedClientId: client.id,
      updatedAt: ts,
    });
  });

  await logActivity({
    simulatedUser: actorName,
    module: 'Recruitment Leads',
    action: 'Converted to Client',
    relatedEntityType: 'Client',
    relatedEntityId: client.id,
    description: `Converted lead ${lead.reference} into client ${client.reference} (${client.companyName}).`,
  });
  return client;
}

/** Workflow 2: Convert Approved Requisition → Job Opening */
export async function convertRequisitionToJobOpening(
  requisitionId: string,
  actorName: string
): Promise<JobOpening> {
  const req = await db.requisitions.get(requisitionId);
  if (!req) throw new Error('Job requisition not found.');
  if (req.convertedJobId) throw new Error('A job opening has already been created from this requisition.');
  if (req.status !== 'Approved') {
    throw new Error('Only approved job requisitions can be converted into job openings.');
  }

  const client = await db.clients.get(req.clientId);
  const ref = await nextReference('JOB');
  const ts = nowISO();
  const job: JobOpening = {
    id: uid(),
    reference: ref,
    title: req.title,
    clientId: req.clientId,
    departmentId: req.departmentId,
    requisitionId: req.id,
    category: 'Software Development',
    description: req.responsibilities,
    approvedVacancies: req.requestedVacancies,
    cancelledVacancies: 0,
    employmentType: req.employmentType,
    workArrangement: req.workArrangement,
    location: req.location,
    qualifications: 'Relevant academic qualification or demonstrable equivalent experience.',
    requiredSkills: req.requiredSkills,
    preferredSkills: req.preferredSkills,
    minExperienceYears: req.minExperienceYears,
    maxExperienceYears: req.maxExperienceYears,
    minSalaryPaise: req.minSalaryPaise,
    maxSalaryPaise: req.maxSalaryPaise,
    startDate: todayISO(),
    targetClosureDate: req.requestedHiringDate,
    assignedRecruiterIds: [],
    hiringManager: req.hiringManager,
    interviewStages: ['Screening', 'Technical Interview', 'Hiring Manager Interview', 'HR Discussion'],
    branchId: client?.branchId ?? 'br-00001',
    status: 'Open',
    createdAt: ts,
    updatedAt: ts,
  };

  await db.transaction('rw', [db.jobOpenings, db.requisitions], async () => {
    await db.jobOpenings.add(job);
    await db.requisitions.update(req.id, {
      status: 'Converted to Opening',
      convertedJobId: job.id,
      updatedAt: ts,
    });
  });

  await logActivity({
    simulatedUser: actorName,
    module: 'Job Requisitions',
    action: 'Converted to Opening',
    relatedEntityType: 'JobOpening',
    relatedEntityId: job.id,
    description: `Created job opening ${job.reference} (${job.title}) from approved requisition ${req.reference}.`,
  });
  return job;
}

/** Workflow 3: Create Candidate Application (prevents duplicate & honors permission state) */
export async function createCandidateApplication(params: {
  candidateId: string;
  jobOpeningId: string;
  assignedRecruiterId: string;
  actorName: string;
  notes?: string;
}): Promise<CandidateApplication> {
  const candidate = await db.candidates.get(params.candidateId);
  if (!candidate) throw new Error('Candidate not found.');
  if (candidate.permissionState === 'Withdrawn' || candidate.permissionState === 'Archived') {
    throw new Error(`Cannot create application: candidate permission state is "${candidate.permissionState}".`);
  }

  const job = await db.jobOpenings.get(params.jobOpeningId);
  if (!job) throw new Error('Job opening not found.');

  const duplicate = await db.applications
    .where('[candidateId+jobOpeningId]')
    .equals([params.candidateId, params.jobOpeningId])
    .first();
  if (duplicate) {
    throw new Error(`Duplicate application blocked: ${candidate.fullName} already applied to ${job.reference}.`);
  }

  const ref = await nextReference('APP');
  const ts = nowISO();
  const app: CandidateApplication = {
    id: uid(),
    reference: ref,
    candidateId: candidate.id,
    jobOpeningId: job.id,
    clientId: job.clientId,
    applicationDate: todayISO(),
    source: candidate.source,
    assignedRecruiterId: params.assignedRecruiterId || candidate.assignedRecruiterId,
    interestConfirmed: true,
    stage: 'Applied',
    stageHistory: [{ fromStage: null, toStage: 'Applied', changedAt: ts, changedBy: params.actorName }],
    availabilityNotes: `Notice period: ${candidate.noticePeriodDays} days`,
    compensationNotes: '',
    followUpDate: format(addDays(new Date(), 3), 'yyyy-MM-dd'),
    notes: params.notes ?? '',
    createdAt: ts,
    updatedAt: ts,
  };

  await db.applications.add(app);
  await logActivity({
    simulatedUser: params.actorName,
    module: 'Applications',
    action: 'Created',
    relatedEntityType: 'Application',
    relatedEntityId: app.id,
    description: `Created application ${app.reference} for ${candidate.reference} → ${job.reference}.`,
  });
  return app;
}

/** Workflow 9: Stage transition & Withdrawal handling (cancels pending interviews & releases reservations) */
export async function transitionApplicationStage(params: {
  applicationId: string;
  toStage: ApplicationStage;
  actorName: string;
  reason?: string;
}): Promise<void> {
  const app = await db.applications.get(params.applicationId);
  if (!app) throw new Error('Application not found.');
  if (app.stage === params.toStage) return;

  const ts = nowISO();
  const newHistory = [
    ...app.stageHistory,
    {
      fromStage: app.stage,
      toStage: params.toStage,
      changedAt: ts,
      changedBy: params.actorName,
      reason: params.reason,
    },
  ];

  await db.transaction('rw', [db.applications, db.interviews, db.offers], async () => {
    await db.applications.update(app.id, {
      stage: params.toStage,
      stageHistory: newHistory,
      updatedAt: ts,
    });

    if (params.toStage === 'Withdrawn') {
      // Cancel pending interviews & release offer vacancy reservations
      const pendingInterviews = await db.interviews
        .where('applicationId')
        .equals(app.id)
        .filter((iv) => iv.status === 'Scheduled' || iv.status === 'Requested' || iv.status === 'Availability Pending')
        .toArray();
      for (const iv of pendingInterviews) {
        await db.interviews.update(iv.id, { status: 'Cancelled', updatedAt: ts });
      }
      const linkedOffers = await db.offers.where('applicationId').equals(app.id).toArray();
      for (const off of linkedOffers) {
        if (off.status !== 'Joined') {
          await db.offers.update(off.id, {
            status: 'Withdrawn',
            reservesVacancy: false,
            updatedAt: ts,
          });
        }
      }
    }
  });

  await logActivity({
    simulatedUser: params.actorName,
    module: 'Pipeline',
    action: 'Stage Changed',
    relatedEntityType: 'Application',
    relatedEntityId: app.id,
    description: `${app.reference} moved from "${app.stage}" to "${params.toStage}".${params.reason ? ` Reason: ${params.reason}` : ''}`,
  });
}

/** Workflow 6: Transactional Joining Confirmation → Placement creation (prevents duplicate joining) */
export async function confirmJoiningAndCreatePlacement(
  joiningId: string,
  actualDate: string,
  actorName: string
): Promise<Placement> {
  const join = await db.joiningRecords.get(joiningId);
  if (!join) throw new Error('Joining record not found.');
  if (join.status === 'Recorded Joined') {
    throw new Error('Joining has already been confirmed for this record.');
  }

  const offer = await db.offers.get(join.offerId);
  if (!offer || offer.status !== 'Recorded Accepted') {
    throw new Error('An accepted offer is required before confirming joining.');
  }

  const existingPlacement = await db.placements.where('joiningId').equals(join.id).first();
  if (existingPlacement) {
    throw new Error(`Placement ${existingPlacement.reference} already exists for this joining record.`);
  }

  const agreement = await db.agreements
    .where('clientId')
    .equals(join.clientId)
    .filter((a) => a.status === 'Active')
    .first();

  const feeModel = agreement?.feeModel ?? 'Fixed Placement Fee';
  const feePct = agreement?.feePercentage ?? 8;
  const fixedFee = agreement?.fixedFeePaise ?? 2000000;
  const replacementDays = agreement?.replacementPeriodDays ?? 90;

  const calculatedFeePaise = calculatePlacementFeePaise({
    feeModel,
    annualCompensationPaise: offer.annualCompensationPaise,
    fixedFeePaise: fixedFee,
    feePercentage: feePct,
  });

  const placementRef = await nextReference('PLC');
  const ts = nowISO();
  const guarEnd = format(addDays(new Date(actualDate), replacementDays), 'yyyy-MM-dd');

  const placement: Placement = {
    id: uid(),
    reference: placementRef,
    applicationId: join.applicationId,
    candidateId: join.candidateId,
    clientId: join.clientId,
    jobOpeningId: join.jobOpeningId,
    offerId: offer.id,
    joiningId: join.id,
    agreementId: agreement?.id,
    recruiterId: join.recruiterId,
    joiningDate: actualDate,
    annualCompensationPaise: offer.annualCompensationPaise,
    feeModelSnapshot: feeModel,
    feePercentageSnapshot: feePct,
    calculatedFeePaise,
    guaranteeStartDate: actualDate,
    guaranteeEndDate: guarEnd,
    clientConfirmationRef: `CONF-${Date.now().toString().slice(-5)}`,
    billingStatus: 'Eligible',
    status: 'Guarantee Period Active',
    notes: 'Created transactionally upon confirmed joining.',
    createdAt: ts,
    updatedAt: ts,
  };

  await db.transaction(
    'rw',
    [db.joiningRecords, db.offers, db.applications, db.placements],
    async () => {
      await db.joiningRecords.update(join.id, {
        status: 'Recorded Joined',
        actualJoiningDate: actualDate,
        updatedAt: ts,
      });
      await db.offers.update(offer.id, {
        status: 'Joined',
        reservesVacancy: false,
        updatedAt: ts,
      });
      const app = await db.applications.get(join.applicationId);
      if (app) {
        await db.applications.update(app.id, {
          stage: 'Joined',
          stageHistory: [
            ...app.stageHistory,
            { fromStage: app.stage, toStage: 'Joined', changedAt: ts, changedBy: actorName, reason: 'Confirmed joining' },
          ],
          updatedAt: ts,
        });
      }
      await db.placements.add(placement);
    }
  );

  await logActivity({
    simulatedUser: actorName,
    module: 'Placements',
    action: 'Confirmed Joining & Created Placement',
    relatedEntityType: 'Placement',
    relatedEntityId: placement.id,
    description: `Confirmed joining ${join.reference} and generated placement ${placement.reference}.`,
  });
  return placement;
}

/** Workflow 7: Generate Placement Invoice (prevents duplicate billing) */
export async function generateInvoiceFromPlacement(
  placementId: string,
  actorName: string
): Promise<Invoice> {
  const plc = await db.placements.get(placementId);
  if (!plc) throw new Error('Placement record not found.');

  const existing = await db.invoices
    .where('placementId')
    .equals(placementId)
    .filter((i) => i.status !== 'Voided')
    .first();
  if (existing) {
    throw new Error(`Duplicate placement billing prevented: invoice ${existing.reference} already exists.`);
  }

  const client = await db.clients.get(plc.clientId);
  const terms = client?.paymentTermsDays ?? 30;
  const items = [
    {
      description: `Placement Fee — ${plc.reference} (${plc.feeModelSnapshot})`,
      quantity: 1,
      unitAmountPaise: plc.calculatedFeePaise,
      discountPaise: 0,
      taxRatePercent: 18,
    },
  ];
  const totals = calculateInvoiceTotals(items);
  const ref = await nextReference('INV');
  const ts = nowISO();
  const invDate = todayISO();

  const invoice: Invoice = {
    id: uid(),
    reference: ref,
    clientId: plc.clientId,
    agreementId: plc.agreementId,
    placementId: plc.id,
    billingTriggerRef: plc.reference,
    invoiceDate: invDate,
    dueDate: format(addDays(new Date(invDate), terms), 'yyyy-MM-dd'),
    items,
    ...totals,
    creditNotePaise: 0,
    paidPaise: 0,
    status: 'Issued',
    paymentTermsDays: terms,
    notes: 'Generated from placement agreement snapshot (Demonstration Invoice).',
    createdAt: ts,
    updatedAt: ts,
  };

  await db.transaction('rw', [db.invoices, db.placements], async () => {
    await db.invoices.add(invoice);
    await db.placements.update(plc.id, { billingStatus: 'Invoiced', updatedAt: ts });
  });

  await logActivity({
    simulatedUser: actorName,
    module: 'Finance',
    action: 'Placement Invoice Generated',
    relatedEntityType: 'Invoice',
    relatedEntityId: invoice.id,
    description: `Generated invoice ${invoice.reference} for placement ${plc.reference}.`,
  });
  return invoice;
}

/** Workflow 7b: Record Client Payment & allocate to an invoice */
export async function recordClientPayment(params: {
  clientId: string;
  invoiceId: string;
  amountPaise: number;
  method: PaymentMethod;
  transactionRef: string;
  actorName: string;
  notes?: string;
}): Promise<ClientPayment> {
  if (params.amountPaise <= 0) throw new Error('Payment amount must be greater than zero.');
  const inv = await db.invoices.get(params.invoiceId);
  if (!inv) throw new Error('Invoice not found.');
  if (inv.status === 'Voided') throw new Error('Cannot allocate payment to a voided invoice.');

  const outstanding = Math.max(0, inv.totalPaise - inv.creditNotePaise - inv.paidPaise);
  if (params.amountPaise > outstanding) {
    throw new Error('Over-allocation blocked: payment exceeds invoice outstanding balance.');
  }

  const ref = await nextReference('PAY');
  const ts = nowISO();
  const payment: ClientPayment = {
    id: uid(),
    reference: ref,
    clientId: params.clientId,
    paymentDate: todayISO(),
    amountPaise: params.amountPaise,
    method: params.method,
    allocations: [{ invoiceId: inv.id, amountPaise: params.amountPaise }],
    unallocatedPaise: 0,
    transactionRef: params.transactionRef || `DEMO-${ref}`,
    recordedBy: params.actorName,
    notes: params.notes ?? '',
    createdAt: ts,
    updatedAt: ts,
  };

  const newPaid = inv.paidPaise + params.amountPaise;
  const newStatus = newPaid >= inv.totalPaise - inv.creditNotePaise ? 'Paid' : 'Partially Paid';

  await db.transaction('rw', [db.payments, db.invoices, db.placements], async () => {
    await db.payments.add(payment);
    await db.invoices.update(inv.id, { paidPaise: newPaid, status: newStatus, updatedAt: ts });
    if (inv.placementId && newStatus === 'Paid') {
      await db.placements.update(inv.placementId, { billingStatus: 'Paid', updatedAt: ts });
    }
  });

  await logActivity({
    simulatedUser: params.actorName,
    module: 'Finance',
    action: 'Payment Recorded',
    relatedEntityType: 'ClientPayment',
    relatedEntityId: payment.id,
    description: `Recorded payment ${payment.reference} allocated to ${inv.reference}.`,
  });
  return payment;
}

/** Backup Export (Versioned JSON) */
export async function exportFullBackupJSON(): Promise<string> {
  const payload: Record<string, unknown> = {
    app: 'LEO TalentBridge',
    schemaVersion: 1,
    exportedAt: nowISO(),
    tables: {} as Record<string, unknown[]>,
  };
  const tables = payload.tables as Record<string, unknown[]>;
  for (const table of db.tables) {
    tables[table.name] = await table.toArray();
  }
  return JSON.stringify(payload, null, 2);
}

/** Validate & Restore Backup JSON transactionally */
export async function validateAndRestoreBackupJSON(
  jsonText: string,
  actorName: string
): Promise<{ totalRecords: number; tableCount: number }> {
  let parsed: any;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('Invalid JSON file. Existing data has been preserved.');
  }
  if (!parsed || parsed.app !== 'LEO TalentBridge' || parsed.schemaVersion !== 1 || typeof parsed.tables !== 'object') {
    throw new Error('Unrecognized backup format or incompatible schema version. Existing data has been preserved.');
  }

  let totalRecords = 0;
  let tableCount = 0;
  const tableMap = new Map(db.tables.map((t) => [t.name, t]));
  const validEntries: [string, any[]][] = [];

  for (const [name, rows] of Object.entries(parsed.tables)) {
    if (!tableMap.has(name) || !Array.isArray(rows)) continue;
    validEntries.push([name, rows]);
    totalRecords += rows.length;
    tableCount++;
  }

  if (tableCount === 0) {
    throw new Error('Backup contains no recognized tables. Existing data has been preserved.');
  }

  await db.transaction('rw', db.tables, async () => {
    for (const [name, rows] of validEntries) {
      const tbl = tableMap.get(name)!;
      await tbl.clear();
      if (rows.length > 0) await tbl.bulkPut(rows);
    }
  });

  await logActivity({
    simulatedUser: actorName,
    module: 'Settings',
    action: 'Backup Restored',
    relatedEntityType: 'Database',
    description: `Restored ${totalRecords} records across ${tableCount} tables from JSON backup.`,
  });

  return { totalRecords, tableCount };
}

/** Controlled Demo Reset */
export async function resetDemoDatabase(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const tbl of db.tables) {
      await tbl.clear();
    }
  });
  await runFullSeed();
}
