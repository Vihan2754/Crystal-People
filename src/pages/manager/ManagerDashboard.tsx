import { useEffect, useState } from 'react';
import { ArrowDownUp, Check, ChevronLeft, ChevronRight, Clock3, Plus, Search, UsersRound } from 'lucide-react';
import ReviewForm from '../../components/ReviewForm';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { StatCard } from '../../components/ui/stat-card';
import { currentMonth, loadTeam, type Employee, type Review } from '../../services/reviewService';

const control = 'h-10 rounded-xl border border-input bg-card px-3 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring';

export default function ManagerDashboard() {
  const [team, setTeam] = useState<{ employees: Employee[]; reviews: Review[] }>();
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('name');
  const [page, setPage] = useState(0);

  const refresh = () => { setFailed(false); loadTeam().then(setTeam).catch(() => setFailed(true)); };
  useEffect(() => { refresh(); }, []);

  if (failed) return <main className="mx-auto max-w-6xl p-4 md:p-8"><Card className="p-6"><p role="alert" className="text-sm text-destructive">Could not load the team.</p><Button variant="outline" className="mt-4" onClick={refresh}>Try again</Button></Card></main>;
  if (!team) return <main className="mx-auto max-w-6xl space-y-4 p-4 md:p-8"><div className="h-8 w-48 animate-pulse rounded-lg bg-muted" /><div className="h-36 animate-pulse rounded-2xl bg-muted" /><div className="h-80 animate-pulse rounded-2xl bg-muted" /></main>;

  const month = currentMonth();
  const rows = team.employees.map((e) => {
    const latest = team.reviews.find((r) => r.employee_id === e.id);
    return { ...e, latest, reviewed: !!latest?.review_month.startsWith(month) };
  });
  const thisMonth = team.reviews.filter((r) => r.review_month.startsWith(month));
  const average = thisMonth.length
    ? (thisMonth.reduce((sum, r) => sum + Number(r.overall_score), 0) / thisMonth.length).toFixed(2) : 'No data';
  const shown = rows
    .filter((r) => r.full_name.toLowerCase().includes(search.toLowerCase())
      && (!department || r.department === department)
      && (!status || r.reviewed === (status === 'reviewed')))
    .sort((a, b) => sort === 'score'
      ? Number(b.latest?.overall_score ?? 0) - Number(a.latest?.overall_score ?? 0)
      : a.full_name.localeCompare(b.full_name));
  const pages = Math.max(1, Math.ceil(shown.length / 10));
  const current = Math.min(page, pages - 1);
  const stats = [
    { label: 'Team members', value: rows.length, icon: UsersRound, detail: 'Active employee profiles', color: 'bg-blue-50 text-blue-700' },
    { label: 'Reviewed this month', value: thisMonth.length, icon: Check, detail: `${rows.length ? Math.round((thisMonth.length / rows.length) * 100) : 0}% of your team`, color: 'bg-emerald-50 text-emerald-700' },
    { label: 'Awaiting review', value: rows.filter((r) => !r.reviewed).length, icon: Clock3, detail: 'Reviews still to complete', color: 'bg-amber-50 text-amber-700' },
    { label: 'Team average', value: average, icon: ArrowDownUp, detail: 'Scores submitted this month', color: 'bg-violet-50 text-violet-700' },
  ];

  return (
    <main className="mx-auto max-w-6xl space-y-7 p-4 md:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-sm font-semibold text-primary">MANAGER WORKSPACE</p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Team overview</h1>
          <p className="mt-1 text-sm text-muted-foreground">Keep up with progress and make space for meaningful feedback.</p>
        </div>
        <Button onClick={() => { setNotice(''); setForm(''); }}><Plus /> Create review</Button>
      </div>
      {notice && <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"><Check className="size-4" />{notice}</p>}
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon, detail, color }) => (
          <StatCard key={label} label={label} value={value} icon={icon} description={detail} iconClassName={color} />
        ))}
      </dl>
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-border p-5 sm:p-6">
          <div>
            <h2 className="font-semibold">Employee reviews</h2>
            <p className="mt-1 text-sm text-muted-foreground">Search, filter, and review your team’s latest progress.</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_190px_170px_190px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Search by name" placeholder="Search employees" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select aria-label="Department" className={control} value={department} onChange={(e) => setDepartment(e.target.value)}>
              <option value="">All departments</option>
              {[...new Set(rows.map((r) => r.department))].map((d) => <option key={d}>{d}</option>)}
            </select>
            <select aria-label="Review status" className={control} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option><option value="reviewed">Reviewed</option><option value="pending">Pending</option>
            </select>
            <select aria-label="Sort" className={control} value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="name">Sort by name</option><option value="score">Sort by latest score</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-180 text-left text-sm">
            <thead className="bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
              <tr><th className="px-6 py-3 font-semibold">Employee</th><th className="px-6 py-3 font-semibold">Department</th><th className="px-6 py-3 font-semibold">Latest review</th><th className="px-6 py-3 font-semibold">This month</th><th className="px-6 py-3 text-right font-semibold">Action</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {shown.slice(current * 10, current * 10 + 10).map((r) => (
                <tr key={r.id} className="transition-colors hover:bg-muted/30">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">{r.full_name.trim().charAt(0).toUpperCase()}</span>
                      <span className="min-w-0"><span className="block truncate font-semibold">{r.full_name}</span><span className="text-xs text-muted-foreground">{r.employee_id}</span></span>
                    </div>
                  </td>
                  <td className="px-6 py-4"><span className="block font-medium">{r.department || '—'}</span><span className="text-xs text-muted-foreground">{r.designation || '—'}</span></td>
                  <td className="px-6 py-4">{r.latest
                    ? <><span className="font-semibold">{Number(r.latest.overall_score).toFixed(2)} / 5</span><span className="ml-2 text-xs text-muted-foreground">{r.latest.review_month.slice(0, 7)}</span></>
                    : <span className="text-muted-foreground">No reviews</span>}</td>
                  <td className="px-6 py-4"><Badge variant={r.reviewed ? 'success' : 'warning'}>{r.reviewed ? <><Check /> Reviewed</> : <><Clock3 /> Pending</>}</Badge></td>
                  <td className="px-6 py-4 text-right"><Button variant="outline" size="sm" onClick={() => { setNotice(''); setForm(r.id); }}>{r.reviewed ? 'Edit review' : 'Review'}</Button></td>
                </tr>
              ))}
              {!shown.length && <tr><td colSpan={5} className="px-6 py-14 text-center"><div className="mx-auto grid size-11 place-items-center rounded-full bg-muted text-muted-foreground"><UsersRound className="size-5" /></div><p className="mt-3 font-medium">No employees found</p><p className="mt-1 text-sm text-muted-foreground">Try adjusting your search or filters.</p></td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-border px-5 py-3 sm:px-6">
          <p className="text-sm text-muted-foreground">{shown.length ? <>Showing <span className="font-medium text-foreground">{current * 10 + 1}–{Math.min((current + 1) * 10, shown.length)}</span> of <span className="font-medium text-foreground">{shown.length}</span></> : 'No results'}</p>
          <div className="flex items-center gap-2">
            <span className="mr-1 hidden text-sm text-muted-foreground sm:inline">Page {current + 1} of {pages}</span>
            <Button aria-label="Previous page" variant="outline" size="icon" className="size-9" disabled={current === 0} onClick={() => setPage(current - 1)}><ChevronLeft /></Button>
            <Button aria-label="Next page" variant="outline" size="icon" className="size-9" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}><ChevronRight /></Button>
          </div>
        </div>
      </Card>
      {form !== null && <ReviewForm employees={team.employees} reviews={team.reviews} initialEmployee={form}
        onClose={() => setForm(null)} onSaved={() => { setForm(null); setNotice('Review saved.'); refresh(); }} />}
    </main>
  );
}
