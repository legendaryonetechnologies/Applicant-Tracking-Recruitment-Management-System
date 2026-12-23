import React, { useEffect, useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Briefcase, Building2, FileText, Handshake, Receipt, Search, Users, X } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { StatusBadge } from '@/components/common/StatusBadge';

interface SearchResult {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  status: string;
  route: string;
  icon: React.ReactNode;
}

export const GlobalSearch: React.FC = () => {
  const open = useAppStore((s) => s.globalSearchOpen);
  const setOpen = useAppStore((s) => s.setGlobalSearchOpen);
  const anonymous = useAppStore((s) => s.anonymousReviewMode);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim().toLowerCase()), 180);
    return () => clearTimeout(t);
  }, [query]);

  const data = useLiveQuery(async () => {
    if (!open) return null;
    const [clients, jobs, candidates, applications, offers, placements, invoices] =
      await Promise.all([
        db.clients.toArray(),
        db.jobOpenings.toArray(),
        db.candidates.toArray(),
        db.applications.toArray(),
        db.offers.toArray(),
        db.placements.toArray(),
        db.invoices.toArray(),
      ]);
    return { clients, jobs, candidates, applications, offers, placements, invoices };
  }, [open]);

  const results = useMemo<SearchResult[]>(() => {
    if (!data || !debounced) return [];
    const q = debounced;
    const out: SearchResult[] = [];

    data.clients
      .filter((c) => c.companyName.toLowerCase().includes(q) || c.reference.toLowerCase().includes(q) || c.city.toLowerCase().includes(q))
      .slice(0, 5)
      .forEach((c) =>
        out.push({
          id: c.id,
          group: 'Clients',
          title: c.companyName,
          subtitle: `${c.reference} · ${c.city} · ${c.industry}`,
          status: c.agreementStatus,
          route: `/clients/${c.id}`,
          icon: <Building2 className="h-4 w-4 text-primary" />,
        })
      );

    data.jobs
      .filter((j) => j.title.toLowerCase().includes(q) || j.reference.toLowerCase().includes(q) || j.requiredSkills.some((s) => s.toLowerCase().includes(q)))
      .slice(0, 5)
      .forEach((j) =>
        out.push({
          id: j.id,
          group: 'Job Openings',
          title: j.title,
          subtitle: `${j.reference} · ${j.location} · ${j.approvedVacancies} vacancies`,
          status: j.status,
          route: `/job-openings/${j.id}`,
          icon: <Briefcase className="h-4 w-4 text-operational" />,
        })
      );

    data.candidates
      .filter((c) => {
        if (c.permissionState === 'Archived') return false;
        const nameMatch = !anonymous && c.fullName.toLowerCase().includes(q);
        return (
          nameMatch ||
          c.reference.toLowerCase().includes(q) ||
          c.anonymousId.toLowerCase().includes(q) ||
          c.skills.some((s) => s.toLowerCase().includes(q)) ||
          c.preferredRole.toLowerCase().includes(q)
        );
      })
      .slice(0, 6)
      .forEach((c) =>
        out.push({
          id: c.id,
          group: 'Candidates',
          title: anonymous ? c.anonymousId : c.fullName,
          subtitle: `${c.reference} · ${c.preferredRole} · ${c.skills.slice(0, 3).join(', ')}`,
          status: c.profileStatus,
          route: `/candidates/${c.id}`,
          icon: <Users className="h-4 w-4 text-accent" />,
        })
      );

    data.applications
      .filter((a) => a.reference.toLowerCase().includes(q) || a.stage.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((a) =>
        out.push({
          id: a.id,
          group: 'Applications',
          title: a.reference,
          subtitle: `Stage: ${a.stage} · Applied ${a.applicationDate}`,
          status: a.stage,
          route: `/applications/${a.id}`,
          icon: <FileText className="h-4 w-4 text-muted-foreground" />,
        })
      );

    data.offers
      .filter((o) => o.reference.toLowerCase().includes(q) || o.positionTitle.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((o) =>
        out.push({
          id: o.id,
          group: 'Offers',
          title: `${o.reference} — ${o.positionTitle}`,
          subtitle: `Proposed joining ${o.proposedJoiningDate}`,
          status: o.status,
          route: `/offers`,
          icon: <FileText className="h-4 w-4 text-primary" />,
        })
      );

    data.placements
      .filter((p) => p.reference.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((p) =>
        out.push({
          id: p.id,
          group: 'Placements',
          title: p.reference,
          subtitle: `Joined ${p.joiningDate} · ${p.feeModelSnapshot}`,
          status: p.status,
          route: `/placements`,
          icon: <Handshake className="h-4 w-4 text-emerald-600" />,
        })
      );

    data.invoices
      .filter((i) => i.reference.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((i) =>
        out.push({
          id: i.id,
          group: 'Invoices',
          title: i.reference,
          subtitle: `Due ${i.dueDate}`,
          status: i.status,
          route: `/invoices`,
          icon: <Receipt className="h-4 w-4 text-amber-600" />,
        })
      );

    return out;
  }, [data, debounced, anonymous]);

  const handleSelect = (route: string) => {
    setOpen(false);
    setQuery('');
    navigate(route);
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px]" />
        <Dialog.Content className="fixed left-1/2 top-[12%] z-50 w-[92vw] max-w-2xl -translate-x-1/2 rounded-card border border-border bg-surface shadow-elevated overflow-hidden focus:outline-none">
          <Dialog.Title className="sr-only">Global Search</Dialog.Title>
          <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
            <Search className="h-4 w-4 text-muted-foreground shrink-0" />
            <input
              autoFocus
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search clients, jobs, skills, candidates, applications, offers, invoices…"
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            <Dialog.Close className="rounded p-1 text-muted-foreground hover:bg-surface-secondary">
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>
          <div className="max-h-[58vh] overflow-y-auto p-2">
            {!debounced ? (
              <div className="px-4 py-10 text-center text-sm text-muted-foreground">
                Type a reference (e.g. <span className="font-mono">LEO-JOB-0001</span>), skill (e.g. <span className="font-medium">React</span>), client name, or candidate…
              </div>
            ) : results.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-muted-foreground">
                No matching records found for “{query}”.
              </div>
            ) : (
              <div className="space-y-1">
                {results.map((r) => (
                  <button
                    key={`${r.group}-${r.id}`}
                    type="button"
                    onClick={() => handleSelect(r.route)}
                    className="flex w-full items-center justify-between gap-3 rounded-input px-3 py-2.5 text-left hover:bg-surface-secondary transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-surface-secondary">
                        {r.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-foreground truncate">{r.title}</div>
                        <div className="text-xs text-muted-foreground truncate">
                          <span className="font-medium text-primary/80">{r.group}</span> · {r.subtitle}
                        </div>
                      </div>
                    </div>
                    <StatusBadge status={r.status} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
