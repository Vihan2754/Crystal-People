import { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Clock3, Lightbulb, ShieldCheck, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import { supabase } from '../services/supabase';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';

type Result = { generated_at: string; insights: { summary: string; trend: string; strengths: string[]; improvementAreas: string[]; recommendations: string[] } };

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isResult(value: unknown): value is Result {
  if (!value || typeof value !== 'object') return false;
  const result = value as Record<string, unknown>;
  if (typeof result.generated_at !== 'string' || !result.insights || typeof result.insights !== 'object') return false;
  const insights = result.insights as Record<string, unknown>;
  return typeof insights.summary === 'string' && typeof insights.trend === 'string'
    && isStringArray(insights.strengths) && isStringArray(insights.improvementAreas)
    && isStringArray(insights.recommendations);
}

export default function Insights() {
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadSavedInsights() {
      try {
        const { data, error: loadError } = await supabase.from('ai_performance_insights')
          .select('insights, generated_at').order('generated_at', { ascending: false }).limit(1).maybeSingle();
        if (!active) return;
        if (loadError) setError('Could not load saved insights. You can still generate a new report.');
        else if (data) setResult(data as Result);
      } catch {
        if (active) setError('Could not load saved insights. You can still generate a new report.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadSavedInsights();
    return () => { active = false; };
  }, []);

  async function generate() {
    setBusy(true); setError('');
    try {
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!data.session) throw new Error('Please sign in again to generate insights.');
      const res = await fetch('/api/ai-insights', {
        method: 'POST',
        headers: { Authorization: `Bearer ${data.session.access_token}` },
      });
      const body: unknown = await res.json();
      if (!res.ok) {
        const message = body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
          ? body.error : 'The AI service could not generate insights.';
        throw new Error(message);
      }
      if (!isResult(body)) throw new Error('The AI service returned an invalid response. Try again.');
      setResult(body);
    } catch (e) {
      setError(e instanceof SyntaxError
        ? 'The AI service is not reachable. Check that the serverless API is running.'
        : e instanceof Error ? e.message : 'The AI service is not reachable.');
    } finally { setBusy(false); }
  }

  const i = result?.insights;
  const sections = i ? [
    { title: 'What’s going well', icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-700', items: i.strengths },
    { title: 'Growth opportunities', icon: TrendingUp, color: 'bg-amber-50 text-amber-700', items: i.improvementAreas },
    { title: 'Suggested next steps', icon: Lightbulb, color: 'bg-blue-50 text-blue-700', items: i.recommendations },
  ] : [];
  const trendIcon = i?.trend === 'Improving' ? TrendingUp : i?.trend === 'Declining' ? TrendingDown : Clock3;
  const TrendIcon = trendIcon;
  const trendVariant = i?.trend === 'Improving' ? 'success' : i?.trend === 'Declining' ? 'warning' : 'secondary';

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 md:p-8">
      <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-indigo-950 via-blue-900 to-blue-700 px-6 py-7 text-white shadow-lg shadow-blue-950/10 sm:px-8 sm:py-9">
        <div className="absolute -right-10 -top-20 size-64 rounded-full bg-cyan-300/20 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <Badge variant="secondary" className="border border-white/15 bg-white/10 text-blue-50"><Sparkles /> PERSONALIZED DEVELOPMENT</Badge>
            <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">AI performance insights</h1>
            <p className="mt-2 text-sm leading-6 text-blue-100/85">Turn your review history into thoughtful observations and practical ideas for your next step.</p>
          </div>
          <Button onClick={generate} disabled={busy} variant="secondary" className="relative w-fit bg-white text-slate-900 hover:bg-blue-50">
            <Sparkles />{busy ? 'Generating…' : result ? 'Refresh insights' : 'Generate insights'}<ArrowRight />
          </Button>
        </div>
      </section>
      <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 px-4 py-3.5 text-sm text-blue-950">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-blue-700" />
        <p><span className="font-semibold">Advisory only.</span> These insights are for personal development, not an official evaluation, and do not change your scores.</p>
      </div>
      {error && <div role="alert" className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-800"><AlertCircle className="mt-0.5 size-5 shrink-0" /><p>{error}</p></div>}
      {loading && <Card><CardContent className="flex items-center gap-3 p-5 text-sm text-muted-foreground"><span className="size-4 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />Loading saved insights…</CardContent></Card>}
      {!loading && !result && !error && <Card className="grid place-items-center px-6 py-14 text-center">
        <div className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"><Sparkles className="size-7" /></div>
        <h2 className="mt-4 font-semibold">Your development brief is ready when you are</h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">Generate a private summary based on your submitted reviews, including strengths and practical recommendations.</p>
        <Button onClick={generate} disabled={busy} className="mt-5"><Sparkles />{busy ? 'Generating…' : 'Generate my insights'}</Button>
      </Card>}
      {i && result && <>
        <Card className="overflow-hidden">
          <div className="h-1 bg-linear-to-r from-blue-500 via-indigo-500 to-violet-500" />
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><CardTitle className="text-lg">Your performance summary</CardTitle><CardDescription className="mt-1">Based on your submitted review history</CardDescription></div>
              <Badge variant={trendVariant}><TrendIcon />{i.trend}</Badge>
            </div>
          </CardHeader>
          <CardContent flushTop>
            <p className="text-base leading-7 text-foreground/90">{i.summary}</p>
            <p className="mt-4 flex items-center gap-2 border-t border-border pt-4 text-xs text-muted-foreground"><Clock3 className="size-3.5" />Generated {new Date(result.generated_at).toLocaleString('en-IN')}</p>
          </CardContent>
        </Card>
        <div className="grid gap-4 lg:grid-cols-3">
          {sections.map(({ title, icon: Icon, color, items }) => (
            <Card key={title} className="h-full">
              <CardHeader className="flex-row items-center gap-3 space-y-0">
                <span className={`grid size-10 place-items-center rounded-xl ${color}`}><Icon className="size-5" /></span>
                <CardTitle>{title}</CardTitle>
              </CardHeader>
              <CardContent flushTop>
                {items.length
                  ? <ul className="space-y-3">{items.map((item) => <li key={item} className="flex gap-2.5 text-sm leading-6 text-muted-foreground"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/60" />{item}</li>)}</ul>
                  : <p className="text-sm text-muted-foreground">No items to show.</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      </>}
    </main>
  );
}
