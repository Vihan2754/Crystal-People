import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, ArrowDownRight, ArrowUpRight, Award, ChartNoAxesColumn, ClipboardList, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { StatCard } from '../components/ui/stat-card';
import { cn } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabase';
import type { Review } from '../services/reviewService';

type Row = Review & { created_at: string; employee: { full_name: string } | null };
const dims = [['output_quality', 'Output quality'], ['attendance', 'Attendance'], ['teamwork', 'Teamwork']] as const;
const scoreWidths = ['w-1/5', 'w-2/5', 'w-3/5', 'w-4/5', 'w-full'] as const;
const label = (d: string) => new Date(d).toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const mean = (n: number[]) => n.reduce((a, b) => a + b, 0) / (n.length || 1);
const scoreVariant = (s: number) => s >= 4 ? 'success' : s >= 3 ? 'warning' : 'destructive';
const page = 'mx-auto max-w-6xl space-y-6 p-4 md:p-8';

function useReviews() {
  const [rows, setRows] = useState<Row[]>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    supabase.from('performance_reviews')
      .select('*, employee:user_profiles!performance_reviews_employee_id_fkey(full_name)')
      .order('review_month', { ascending: false }).limit(1000)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setFailed(true);
        else setRows(data as unknown as Row[]);
      });
    return () => { active = false; };
  }, []);
  return { rows, failed };
}

function Trend({ rows }: { rows: Row[] }) {
  const data = [...new Set(rows.map((r) => r.review_month))].sort().map((m) => ({
    month: label(m), score: Number(mean(rows.filter((r) => r.review_month === m).map((r) => Number(r.overall_score))).toFixed(2)),
  }));
  return (
    <Card>
      <CardHeader><CardTitle>Monthly performance trend</CardTitle><CardDescription>Average score across submitted reviews</CardDescription></CardHeader>
      <CardContent flushTop className="h-62.5">
        {data.length
          ? <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
              <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e8edf5" />
              <XAxis dataKey="month" axisLine={false} tickLine={false} fontSize={12} tick={{ fill: '#64748b' }} />
              <YAxis domain={[1, 5]} axisLine={false} tickLine={false} fontSize={12} tick={{ fill: '#64748b' }} />
              <Tooltip />
              <Line dataKey="score" name="Average score" type="monotone" stroke="#4666e8" strokeWidth={3} dot={{ r: 4, fill: '#4666e8', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
          : <div className="grid h-full place-items-center text-sm text-muted-foreground">No trend data available yet.</div>}
      </CardContent>
    </Card>
  );
}

export function Overview() {
  const { profile } = useAuth();
  const { rows, failed } = useReviews();
  if (failed) return <main className={page}><Card className="p-6"><p role="alert" className="text-sm text-destructive">Could not load your reviews. Refresh to try again.</p></Card></main>;
  if (!rows) return <main className={page}><div className="h-28 animate-pulse rounded-2xl bg-muted" /><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-muted" />)}</div></main>;

  const latest = rows[0];
  const averages = dims.map(([key, name]) => ({ name, score: Number(mean(rows.map((r) => r[key])).toFixed(2)) }));
  const best = [...averages].sort((a, b) => b.score - a.score)[0];
  const previous = rows[1];
  const scoreDelta = previous && latest ? Number(latest.overall_score) - Number(previous.overall_score) : 0;
  const stats = [
    { label: 'Average score', value: mean(rows.map((r) => Number(r.overall_score))).toFixed(2), hint: 'Across all your reviews', icon: ChartNoAxesColumn, tone: 'bg-blue-50 text-blue-700', trend: null as number | null },
    { label: 'Latest score', value: latest ? Number(latest.overall_score).toFixed(2) : '—', hint: latest ? label(latest.review_month) : 'No reviews yet', icon: Activity, tone: 'bg-violet-50 text-violet-700', trend: scoreDelta },
    { label: 'Reviews received', value: rows.length, hint: 'Your feedback history', icon: ClipboardList, tone: 'bg-amber-50 text-amber-700', trend: null },
    { label: 'Strongest area', value: rows.length ? best.name : '—', hint: rows.length ? `${best.score.toFixed(2)} average score` : 'Scores appear after your first review', icon: Award, tone: 'bg-emerald-50 text-emerald-700', trend: null },
  ];

  return (
    <main className={page}>
      <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-slate-950 via-blue-950 to-indigo-900 px-6 py-7 text-white shadow-lg shadow-blue-950/10 sm:px-8 sm:py-9">
        <div className="absolute -right-10 -top-20 size-64 rounded-full bg-blue-400/20 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-blue-200">YOUR GROWTH, IN FOCUS</p>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Welcome back, {profile?.full_name.split(' ')[0]}</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/80">See how your work is progressing and find helpful feedback from your manager.</p>
          </div>
          <Button asChild variant="secondary" className="relative w-fit bg-white text-slate-900 hover:bg-blue-50">
            <Link to="/employee/insights"><Sparkles /> View AI insights</Link>
          </Button>
        </div>
      </section>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label: title, value, hint, icon, tone, trend }) => (
          <StatCard key={title} label={title} value={value} icon={icon} iconClassName={tone}
            description={trend !== null && trend !== 0
              ? <span className="flex items-center gap-1">{trend > 0 ? <ArrowUpRight className="size-3.5 text-emerald-600" /> : <ArrowDownRight className="size-3.5 text-rose-600" />}{Math.abs(trend).toFixed(2)} vs previous review</span>
              : hint} />
        ))}
      </dl>
      {!latest ? (
        <Card className="grid place-items-center px-6 py-14 text-center">
          <div className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"><ClipboardList className="size-7" /></div>
          <h2 className="mt-4 font-semibold">Your feedback will appear here</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">Once your manager submits your first review, you’ll find scores, notes, and development feedback on this page.</p>
        </Card>
      ) : <>
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-4">
            <div><CardTitle>Latest review</CardTitle><CardDescription className="mt-1">{label(latest.review_month)} · Feedback from your manager</CardDescription></div>
            <Badge variant={scoreVariant(Number(latest.overall_score))} className="text-sm">{Number(latest.overall_score).toFixed(2)} / 5</Badge>
          </CardHeader>
          <CardContent flushTop className="grid gap-5 lg:grid-cols-[1fr_0.85fr]">
            <div className="space-y-4">
              {dims.map(([key, name]) => (
                <div key={key}>
                  <div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">{name}</span><span className="tabular-nums text-muted-foreground">{latest[key]} / 5</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full bg-primary transition-all ${scoreWidths[latest[key] - 1]}`} /></div>
                </div>
              ))}
            </div>
            <blockquote className="rounded-2xl bg-muted/70 p-4 text-sm leading-6 text-muted-foreground">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-foreground">Manager feedback</p>
              “{latest.comment}”
            </blockquote>
          </CardContent>
        </Card>
        <div className="grid gap-5 lg:grid-cols-2">
          <Trend rows={rows} />
          <Card>
            <CardHeader><CardTitle>Average by area</CardTitle><CardDescription>Your score breakdown by skill area</CardDescription></CardHeader>
            <CardContent flushTop className="h-62.5">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={averages} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                  <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e8edf5" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={11} tick={{ fill: '#64748b' }} />
                  <YAxis domain={[0, 5]} axisLine={false} tickLine={false} fontSize={12} tick={{ fill: '#64748b' }} />
                  <Tooltip />
                  <Bar dataKey="score" name="Average score" fill="#6279ec" radius={[8, 8, 2, 2]} maxBarSize={54} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </>}
    </main>
  );
}

export function History() {
  const { profile } = useAuth();
  const { rows, failed } = useReviews();
  const [year, setYear] = useState('');
  if (failed) return <main className={page}><Card className="p-6"><p role="alert" className="text-sm text-destructive">Could not load reviews. Refresh to try again.</p></Card></main>;
  if (!rows) return <main className={page}><div className="h-8 w-56 animate-pulse rounded-lg bg-muted" /><div className="h-64 animate-pulse rounded-2xl bg-muted" /></main>;
  const manager = profile?.role === 'manager';
  const shown = rows.filter((r) => r.review_month.startsWith(year));

  return (
    <main className={page}>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-sm font-semibold text-primary">{manager ? 'MANAGER WORKSPACE' : 'YOUR FEEDBACK'}</p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{manager ? 'Review history' : 'Feedback timeline'}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{manager ? 'Browse submitted employee reviews and score trends.' : 'A record of your progress and feedback over time.'}</p>
        </div>
        <select aria-label="Year" value={year} onChange={(e) => setYear(e.target.value)} className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-40">
          <option value="">All years</option>
          {[...new Set(rows.map((r) => r.review_month.slice(0, 4)))].map((y) => <option key={y}>{y}</option>)}
        </select>
      </div>
      {manager && <Trend rows={shown} />}
      {!shown.length && (
        <Card className="grid place-items-center px-6 py-14 text-center">
          <div className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground"><ClipboardList className="size-6" /></div>
          <p className="mt-3 font-medium">No reviews to show</p>
          <p className="mt-1 text-sm text-muted-foreground">Submitted reviews will appear here.</p>
        </Card>
      )}
      {!!shown.length && <ol className="relative space-y-4 before:absolute before:bottom-4 before:left-3.75 before:top-4 before:w-px before:bg-border">
        {shown.map((r) => (
          <li key={r.id} className="relative pl-9">
            <span className="absolute left-2 top-6 z-10 size-3.5 rounded-full border-[3px] border-background bg-primary ring-2 ring-primary/15" />
            <Card className="overflow-hidden">
              <details>
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-5 [&::-webkit-details-marker]:hidden sm:p-6">
                  <div>
                    <p className="font-semibold">{manager && r.employee?.full_name ? `${r.employee.full_name} · ` : ''}{label(r.review_month)}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Submitted {new Date(r.created_at).toLocaleDateString('en-IN')}</p>
                  </div>
                  <Badge variant={scoreVariant(Number(r.overall_score))} className="text-sm">{Number(r.overall_score).toFixed(2)} / 5</Badge>
                </summary>
                <div className="space-y-3 border-t border-border bg-muted/20 px-5 py-4 sm:px-6">
                  <div className="grid gap-2 sm:grid-cols-3">
                    {dims.map(([key, name]) => <div key={key} className="rounded-xl bg-card p-3 text-sm"><p className="text-xs text-muted-foreground">{name}</p><p className="mt-1 font-semibold">{r[key]} / 5</p></div>)}
                  </div>
                  <p className="text-sm leading-6">{r.comment}</p>
                  {dims.map(([key, name]) => r[`${key}_note`] && <p key={key} className="text-sm text-muted-foreground"><span className="font-medium text-foreground">{name}:</span> {r[`${key}_note`]}</p>)}
                </div>
              </details>
            </Card>
          </li>
        ))}
      </ol>}
    </main>
  );
}
