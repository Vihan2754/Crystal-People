import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { supabase } from '../services/supabase';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';

const schema = z.object({ email: z.email('Enter a valid email'), password: z.string().min(1, 'Enter your password') });

export default function Login() {
  const [show, setShow] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
    useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  const submit = handleSubmit(async (values) => {
    const { error } = await supabase.auth.signInWithPassword(values);
    if (error) setError('root', { message: error.status === 400 ? 'Wrong email or password.' : 'Could not sign in. Try again.' });
  });

  return (
    <main className="min-h-screen bg-card md:grid md:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-slate-950 px-12 py-14 text-white md:flex md:flex-col md:justify-between lg:px-20">
        <div className="absolute -right-36 -top-32 size-112 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-28 size-120 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-2xl bg-blue-500">
            <Sparkles className="size-5" />
          </div>
          <span className="text-lg font-bold tracking-tight">Crystal People</span>
        </div>
        <div className="relative max-w-xl py-12">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold tracking-wide text-blue-200">
            <span className="size-1.5 rounded-full bg-emerald-400" /> PEOPLE & PERFORMANCE
          </p>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight lg:text-5xl">
            Better conversations.<br /><span className="text-blue-300">Stronger teams.</span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-7 text-slate-300">
            A thoughtful space to share feedback, celebrate progress, and support growth at every stage.
          </p>
          <div className="mt-10 space-y-4 text-sm text-slate-200">
            {['Clear monthly performance reviews', 'Private employee feedback timeline', 'Actionable, advisory AI insights'].map((item) => (
              <p key={item} className="flex items-center gap-3"><span className="grid size-6 place-items-center rounded-full bg-emerald-400/15 text-emerald-300"><ShieldCheck className="size-4" /></span>{item}</p>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-slate-400">A more human way to grow, together.</p>
      </section>
      <section className="grid min-h-screen place-items-center bg-background px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 md:hidden">
            <div className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground"><Sparkles className="size-5" /></div>
            <span className="font-bold tracking-tight">Crystal People</span>
          </div>
          <Card className="border-border/80 shadow-xl shadow-slate-900/5">
            <CardHeader className="space-y-2 p-6 sm:p-8">
              <p className="text-sm font-semibold text-primary">Welcome back</p>
              <CardTitle className="text-2xl">Sign in to your account</CardTitle>
              <CardDescription>Enter your work credentials to continue to your workspace.</CardDescription>
            </CardHeader>
            <CardContent flushTop className="px-6 pb-6 sm:px-8 sm:pb-8">
              <form onSubmit={submit} noValidate className="space-y-5">
                <div className="space-y-2">
                  <label htmlFor="email" className="text-sm font-medium">Work email</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input id="email" type="email" autoComplete="username" aria-invalid={!!errors.email}
                      placeholder="you@company.com" className="h-11 pl-10" {...register('email')} />
                  </div>
                  {errors.email && <p role="alert" className="text-sm text-destructive">{errors.email.message}</p>}
                </div>
                <div className="space-y-2">
                  <label htmlFor="password" className="text-sm font-medium">Password</label>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input id="password" type={show ? 'text' : 'password'} autoComplete="current-password"
                      aria-invalid={!!errors.password} placeholder="Enter your password" className="h-11 pl-10 pr-12" {...register('password')} />
                    <Button type="button" variant="ghost" size="icon" aria-label={show ? 'Hide password' : 'Show password'}
                      className="absolute right-1 top-1/2 size-9 -translate-y-1/2 text-muted-foreground"
                      onClick={() => setShow(!show)}>
                      {show ? <EyeOff /> : <Eye />}
                    </Button>
                  </div>
                  {errors.password && <p role="alert" className="text-sm text-destructive">{errors.password.message}</p>}
                </div>
                {errors.root && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2.5 text-sm text-destructive">{errors.root.message}</p>}
                <Button disabled={isSubmitting} className="h-11 w-full">
                  {isSubmitting ? 'Signing in…' : <>Sign in <ArrowRight /></>}
                </Button>
              </form>
            </CardContent>
          </Card>
          <p className="mt-6 text-center text-xs text-muted-foreground">Your workspace is protected and only available to your organization.</p>
        </div>
      </section>
    </main>
  );
}
