import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft } from 'lucide-react';
import { db } from '@/database/db';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { formatDate, formatINR } from '@/utils/format';

const TABS = ['Overview', 'Contacts', 'Agreements', 'Job Openings', 'Placements', 'Invoices'] as const;

export const ClientDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview');

  const data = useLiveQuery(async () => {
    if (!id) return null;
    const client = await db.clients.get(id);
    if (!client) return { client: null };
    const [contacts, agreements, jobs, placements, invoices] = await Promise.all([
      db.clientContacts.where('clientId').equals(id).toArray(),
      db.agreements.where('clientId').equals(id).toArray(),
      db.jobOpenings.where('clientId').equals(id).toArray(),
      db.placements.where('clientId').equals(id).toArray(),
      db.invoices.where('clientId').equals(id).toArray(),
    ]);
    return { client, contacts, agreements, jobs, placements, invoices };
  }, [id]);

  if (!data) return <div className="py-12 text-center text-sm text-muted-foreground">Loading client…</div>;
  if (!data.client) {
    return (
      <EmptyState
        title="Client company not found"
        description="This client record does not exist."
        action={<button onClick={() => navigate('/clients')} className="h-9 rounded-input bg-primary px-4 text-xs font-medium text-primary-foreground">Back to Clients</button>}
      />
    );
  }

  const c = data.client;
  return (
    <div className="space-y-5">
      <button onClick={() => navigate('/clients')} className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Client Companies
      </button>

      <div className="rounded-card border border-border bg-surface p-5 shadow-card">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-heading text-2xl font-bold">{c.companyName}</h1>
          <span className="font-mono text-xs text-muted-foreground">{c.reference}</span>
          <StatusBadge status={c.agreementStatus} />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{c.industry} · {c.city}, {c.state} · {c.email}</p>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-border pb-px">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`whitespace-nowrap px-3.5 py-2 text-xs font-medium border-b-2 transition-colors ${
              tab === t ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Overview' && (
        <div className="rounded-card border border-border bg-surface p-5">
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div><dt className="text-muted-foreground">Primary Contact</dt><dd className="font-medium mt-0.5">{c.contactPerson}</dd></div>
            <div><dt className="text-muted-foreground">Phone Placeholder</dt><dd className="font-mono mt-0.5">{c.phone}</dd></div>
            <div><dt className="text-muted-foreground">Payment Terms</dt><dd className="mt-0.5">Net {c.paymentTermsDays} days</dd></div>
            <div><dt className="text-muted-foreground">Sample Tax Ref</dt><dd className="font-mono mt-0.5">{c.taxReference}</dd></div>
            <div><dt className="text-muted-foreground">Website Ref</dt><dd className="mt-0.5">{c.website}</dd></div>
            <div><dt className="text-muted-foreground">Office Address</dt><dd className="mt-0.5">{c.address}</dd></div>
          </dl>
        </div>
      )}

      {tab === 'Contacts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {data.contacts?.map((cnt) => (
            <div key={cnt.id} className="rounded-card border border-border bg-surface p-4 text-xs">
              <div className="font-semibold text-sm">{cnt.name}</div>
              <div className="text-muted-foreground">{cnt.role} · {cnt.department}</div>
              <div className="mt-1 font-mono">{cnt.email} · {cnt.phone}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'Agreements' && (
        <div className="space-y-2.5">
          {data.agreements?.map((a) => (
            <div key={a.id} className="rounded-card border border-border bg-surface p-4 flex justify-between items-center text-xs">
              <div>
                <div className="font-mono font-semibold">{a.reference} — {a.feeModel}</div>
                <div className="text-muted-foreground">{formatDate(a.startDate)} → {formatDate(a.endDate)} · Replacement: {a.replacementPeriodDays} days</div>
              </div>
              <StatusBadge status={a.status} />
            </div>
          ))}
        </div>
      )}

      {tab === 'Job Openings' && (
        <div className="space-y-2.5">
          {data.jobs?.map((j) => (
            <button key={j.id} onClick={() => navigate(`/job-openings/${j.id}`)} className="w-full text-left rounded-card border border-border bg-surface p-4 flex justify-between items-center hover:border-primary/40 text-xs">
              <div>
                <div className="font-semibold text-sm">{j.title}</div>
                <div className="text-muted-foreground font-mono">{j.reference} · {j.approvedVacancies} approved vacancies · {j.location}</div>
              </div>
              <StatusBadge status={j.status} />
            </button>
          ))}
        </div>
      )}

      {tab === 'Placements' && (
        <div className="space-y-2.5">
          {data.placements?.map((p) => (
            <div key={p.id} className="rounded-card border border-border bg-surface p-4 flex justify-between items-center text-xs">
              <div>
                <div className="font-mono font-semibold">{p.reference}</div>
                <div className="text-muted-foreground">Joined {formatDate(p.joiningDate)} · Fee: {formatINR(p.calculatedFeePaise)}</div>
              </div>
              <StatusBadge status={p.billingStatus} />
            </div>
          ))}
        </div>
      )}

      {tab === 'Invoices' && (
        <div className="space-y-2.5">
          {data.invoices?.map((i) => (
            <div key={i.id} className="rounded-card border border-border bg-surface p-4 flex justify-between items-center text-xs">
              <div>
                <div className="font-mono font-semibold">{i.reference}</div>
                <div className="text-muted-foreground">Total: {formatINR(i.totalPaise)} · Paid: {formatINR(i.paidPaise)} · Due {formatDate(i.dueDate)}</div>
              </div>
              <StatusBadge status={i.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
