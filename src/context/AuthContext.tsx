import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '../services/supabase';

export type Profile = { id: string; full_name: string; role: 'manager' | 'employee' };
type Auth = { profile: Profile | null; loading: boolean; error: string };
const Context = createContext<Auth>({ profile: null, loading: true, error: '' });
export const useAuth = () => useContext(Context);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    setError('');
    if (!userId) { setProfile(null); return; }
    let active = true;
    supabase.from('user_profiles').select('id, full_name, role').eq('id', userId).single()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setError('We could not load your profile.');
        else setProfile(data as Profile);
      });
    return () => { active = false; };
  }, [userId]);

  const current = profile && profile.id === userId ? profile : null;
  const loading = userId === undefined || (!!userId && !current && !error);
  return <Context.Provider value={{ profile: current, loading, error }}>{children}</Context.Provider>;
}
