import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CalendarDays, CheckCircle2, LoaderCircle, Sparkles } from 'lucide-react';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { useAuth } from '../context/AuthContext';
import { currentMonth, saveReview, type Employee, type Review } from '../services/reviewService';
import { supabase } from '../services/supabase';

const score = z.enum(['1', '2', '3', '4', '5'], { error: 'Pick a score' });
const note = z.string().max(500);
const schema = z.object({
  output_quality: score, attendance: score, teamwork: score,
  output_quality_note: note, attendance_note: note, teamwork_note: note,
  comment: z.string().trim().min(1, 'Write a comment').max(2000),
});
type Values = z.infer<typeof schema>;

const dimensions = [
  ['output_quality', 'Output quality', 'Accuracy, productivity and delivery'],
  ['attendance', 'Attendance', 'Punctuality and consistency'],
  ['teamwork', 'Teamwork', 'Collaboration and communication'],
] as const;
const select = 'mt-1 h-10 w-full rounded-xl border border-input bg-card px-3 text-sm shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring';

type Props = { employees: Employee[]; reviews: Review[]; initialEmployee: string; onClose: () => void; onSaved: () => void };

export default function ReviewForm({ employees, reviews, initialEmployee, onClose, onSaved }: Props) {
  const [employeeId, setEmployeeId] = useState(initialEmployee);
  const [month, setMonth] = useState(currentMonth());
  const validMonth = /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && month <= currentMonth();
  const existing = reviews.find((r) => r.employee_id === employeeId && r.review_month.startsWith(month));
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <Badge variant={existing ? 'secondary' : 'default'} className="w-fit">{existing ? 'UPDATE REVIEW' : 'NEW REVIEW'}</Badge>
          <DialogTitle className="pt-1 text-xl">{existing ? 'Edit performance review' : 'Create performance review'}</DialogTitle>
          <DialogDescription>Share clear, constructive feedback to support employee growth.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">Employee
          <select className={select} value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
            <option value="">Select an employee</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.full_name}</option>)}
          </select>
          </label>
          <label className="block text-sm font-medium">Review month
            <div className="relative mt-1">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="month" className="pl-10" value={month} max={currentMonth()} onChange={(e) => setMonth(e.target.value)} />
            </div>
          </label>
        </div>
        {!employeeId && <p className="flex items-center gap-2 text-sm text-muted-foreground"><AlertCircle className="size-4" />Select an employee to continue.</p>}
        {!validMonth && <p role="alert" className="flex items-center gap-2 text-sm text-destructive"><AlertCircle className="size-4" />Pick this month or an earlier one.</p>}
        {employeeId && validMonth
          ? <Fields key={`${employeeId}-${month}`} {...{ employeeId, month, existing, onClose, onSaved }} />
          : <div className="flex justify-end"><Button variant="outline" onClick={onClose}>Cancel</Button></div>}
      </DialogContent>
    </Dialog>
  );
}

function Fields({ employeeId, month, existing, onClose, onSaved }:
  { employeeId: string; month: string; existing?: Review; onClose: () => void; onSaved: () => void }) {
  const { profile } = useAuth();
  const [pending, setPending] = useState<Values>();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const [improving, setImproving] = useState(false);
  const [improvedFeedback, setImprovedFeedback] = useState('');
  const [improvementFailure, setImprovementFailure] = useState('');
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: existing && {
      output_quality: String(existing.output_quality) as Values['output_quality'],
      attendance: String(existing.attendance) as Values['attendance'],
      teamwork: String(existing.teamwork) as Values['teamwork'],
      output_quality_note: existing.output_quality_note ?? '', attendance_note: existing.attendance_note ?? '',
      teamwork_note: existing.teamwork_note ?? '', comment: existing.comment,
    },
  });
  const picked = watch(['output_quality', 'attendance', 'teamwork']);
  const comment = watch('comment') ?? '';
  const commentField = register('comment');

  async function save(v: Values) {
    setBusy(true); setFailure('');
    try {
      await saveReview({ ...v, employee_id: employeeId, manager_id: profile!.id, review_month: `${month}-01`,
        output_quality: Number(v.output_quality), attendance: Number(v.attendance), teamwork: Number(v.teamwork) }, existing);
      onSaved();
    } catch (e) {
      setFailure(e instanceof Error ? e.message : 'Could not save.');
      setBusy(false); setPending(undefined);
    }
  }

  async function improveFeedback() {
    if (!comment.trim() || improving) return;
    setImproving(true);
    setImprovementFailure('');
    setImprovedFeedback('');
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      if (!data.session) throw new Error('Please sign in again to improve feedback.');

      const response = await fetch('/api/improve-feedback', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${data.session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ feedback: comment }),
      });
      const body: unknown = await response.json();
      if (!response.ok) {
        const message = body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
          ? body.error : 'Could not improve the feedback. Try again.';
        throw new Error(message);
      }
      if (!body || typeof body !== 'object' || !('improvedFeedback' in body)
        || typeof body.improvedFeedback !== 'string' || !body.improvedFeedback.trim()) {
        throw new Error('The AI returned an invalid suggestion. Try again.');
      }
      setImprovedFeedback(body.improvedFeedback.trim());
    } catch (error) {
      setImprovementFailure(error instanceof Error ? error.message : 'Could not improve the feedback. Try again.');
    } finally {
      setImproving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit((v) => {
      if (improving) return;
      if (existing) setPending(v);
      else void save(v);
    })} className="space-y-4">
      {dimensions.map(([name, label, help]) => (
        <fieldset key={name} className="rounded-xl border border-border bg-muted/30 p-4">
          <legend className="px-1 text-sm font-semibold">{label}</legend>
          <p className="text-xs text-muted-foreground">{help}</p>
          <div className="my-3 flex gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n}>
                <input type="radio" value={n} aria-label={`${label}: ${n} out of 5`} className="peer sr-only" {...register(name)} />
                <span className="grid size-10 cursor-pointer place-items-center rounded-xl border border-input bg-card text-sm font-semibold text-muted-foreground transition peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2">{n}</span>
              </label>
            ))}
          </div>
          {errors[name] && <p role="alert" className="mb-2 text-sm text-destructive">{errors[name].message}</p>}
          <Input aria-label={`${label} explanation`} placeholder="Add a note (optional)" maxLength={500} {...register(`${name}_note`)} />
        </fieldset>
      ))}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="review-comment" className="text-sm font-medium">Overall feedback</label>
          <Button type="button" variant="outline" size="sm" className="border-primary/20 bg-primary/5 text-primary shadow-sm hover:bg-primary/10" disabled={busy || improving || !comment.trim()} onClick={improveFeedback}>
            {improving ? <LoaderCircle className="animate-spin" /> : <Sparkles />}
            {improving ? 'Improving…' : 'Improve with AI'}
          </Button>
        </div>
        <Textarea id="review-comment" rows={3} placeholder="Share specific observations and helpful next steps…"
          disabled={improving} {...commentField}
          onChange={(event) => {
            void commentField.onChange(event);
            setImprovedFeedback('');
            setImprovementFailure('');
          }} />
        <p className="text-xs text-muted-foreground">Only this feedback text is sent to Google AI. Review the suggestion before using it.</p>
        {improvementFailure && <p role="alert" className="flex items-center gap-2 text-sm text-destructive"><AlertCircle className="size-4" />{improvementFailure}</p>}
        {improvedFeedback && (
          <div className="space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-primary"><Sparkles className="size-4" />Suggested rewrite</p>
            <p className="whitespace-pre-wrap text-sm leading-6">{improvedFeedback}</p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setImprovedFeedback('')}>Keep original</Button>
              <Button type="button" size="sm" onClick={() => {
                setValue('comment', improvedFeedback, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
                setImprovedFeedback('');
              }}>Use suggestion</Button>
            </div>
          </div>
        )}
      </div>
      {errors.comment && <p role="alert" className="text-sm text-destructive">{errors.comment.message}</p>}
      {picked.every(Boolean) && <div className="flex items-center justify-between rounded-xl bg-primary/5 px-4 py-3"><span className="text-sm font-medium">Overall score</span><Badge variant="default" className="text-sm">{(picked.reduce((a, b) => a + Number(b), 0) / 3).toFixed(2)} / 5</Badge></div>}
      {failure && <p role="alert" className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2.5 text-sm text-destructive"><AlertCircle className="size-4" />{failure}</p>}
      {pending ? (
        <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-medium text-amber-900">This replaces the saved review. Are you sure?</p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setPending(undefined)}>Keep editing</Button>
            <Button type="button" disabled={busy || improving} onClick={() => save(pending)}>{busy ? 'Updating…' : 'Confirm update'}</Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={busy || improving}>{busy ? 'Saving…' : <><CheckCircle2 />{existing ? 'Save changes' : 'Submit review'}</>}</Button>
        </div>
      )}
    </form>
  );
}
