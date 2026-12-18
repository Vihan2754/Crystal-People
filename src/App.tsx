import { lazy, Suspense } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth, type Profile } from './context/AuthContext';
import { supabase } from './services/supabase';
import { Activity, ChartNoAxesCombined, ClipboardList, LayoutDashboard, LogOut, Sparkles, UsersRound } from 'lucide-react';
import { Button } from './components/ui/button';
import { Card, CardContent } from './components/ui/card';
import { cn } from './lib/utils';
import Login from './pages/Login';
const ManagerDashboard = lazy(() => import('./pages/manager/ManagerDashboard'));
const History = lazy(() => import('./pages/Performance').then((m) => ({ default: m.History })));
const Overview = lazy(() => import('./pages/Performance').then((m) => ({ default: m.Overview })));
const Insights = lazy(() => import('./pages/Insights'));

const links = {
  manager: [
    { to: '/manager', label: 'Team overview', icon: UsersRound },
    { to: '/manager/history', label: 'Review history', icon: ClipboardList },
  ],
  employee: [
    { to: '/employee', label: 'Overview', icon: LayoutDashboard },
    { to: '/employee/timeline', label: 'Feedback timeline', icon: Activity },
    { to: '/employee/insights', label: 'AI insights', icon: Sparkles },
  ],
};

function Shell({ role }: { role: Profile['role'] }) {
  const { profile } = useAuth();
  if (!profile) return <Navigate to="/login" replace />;
  if (profile.role !== role) return <Navigate to={`/${profile.role}`} replace />;
  const initials = profile.full_name.trim().charAt(0).toUpperCase() || 'U';

  return (
    <div className="min-h-screen bg-background md:flex">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card md:fixed md:inset-y-0 md:flex md:flex-col">
        <div className="flex h-20 items-center gap-3 px-6">
          <div className="grid size-10 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
            <ChartNoAxesCombined className="size-5" />
          </div>
          <div>
            <p className="font-bold tracking-tight">Crystal People</p>
            <p className="text-xs text-muted-foreground">Performance workspace</p>
          </div>
        </div>
        <div className="px-4 pt-5">
          <p className="px-3 pb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Workspace</p>
          <nav className="space-y-1">
            {links[role].map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end className={({ isActive }) => cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
              )}>
                <Icon className="size-4.5" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="mt-auto border-t border-border p-4">
          <div className="flex items-center gap-3 rounded-xl bg-muted/70 p-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-full bg-linear-to-br from-blue-500 to-indigo-600 text-sm font-bold text-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{profile.full_name}</p>
              <p className="text-xs capitalize text-muted-foreground">{role}</p>
            </div>
          </div>
          <Button variant="ghost" className="mt-2 w-full justify-start text-muted-foreground" onClick={() => supabase.auth.signOut()}>
            <LogOut /> Log out
          </Button>
        </div>
      </aside>
      <div className="min-w-0 flex-1 md:pl-64">
        <header className="border-b border-border bg-card px-4 py-3 md:hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
                <ChartNoAxesCombined className="size-5" />
              </div>
              <span className="font-bold">Crystal People</span>
            </div>
            <Button aria-label="Log out" variant="ghost" size="icon" onClick={() => supabase.auth.signOut()}>
              <LogOut />
            </Button>
          </div>
          <nav className="mt-3 flex gap-1 overflow-x-auto pb-0.5">
            {links[role].map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end className={({ isActive }) => cn(
                'flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold',
                isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-accent',
              )}>
                <Icon className="size-4" />
                {label}
              </NavLink>
            ))}
          </nav>
        </header>
        <Suspense fallback={<div className="mx-auto max-w-6xl space-y-4 p-5 md:p-8"><div className="h-8 w-56 animate-pulse rounded-lg bg-muted" /><div className="h-40 animate-pulse rounded-2xl bg-muted" /></div>}>
          <Outlet />
        </Suspense>
      </div>
    </div>
  );
}

export default function App() {
  const { profile, loading, error } = useAuth();
  if (loading) return <p className="p-4">Loading…</p>;
  if (error) return <main className="grid min-h-screen place-items-center bg-background p-4"><Card className="w-full max-w-md"><CardContent className="space-y-4 p-6"><p role="alert" className="text-sm text-destructive">{error}</p><Button variant="outline" onClick={() => supabase.auth.signOut()}><LogOut /> Sign out</Button></CardContent></Card></main>;
  const home = profile ? `/${profile.role}` : '/login';
  return (
    <Routes>
      <Route path="/login" element={profile ? <Navigate to={home} replace /> : <Login />} />
      <Route path="/manager" element={<Shell role="manager" />}>
        <Route index element={<ManagerDashboard />} />
        <Route path="history" element={<History />} />
      </Route>
      <Route path="/employee" element={<Shell role="employee" />}>
        <Route index element={<Overview />} />
        <Route path="timeline" element={<History />} />
        <Route path="insights" element={<Insights />} />
      </Route>
      <Route path="*" element={<Navigate to={home} replace />} />
    </Routes>
  );
}
