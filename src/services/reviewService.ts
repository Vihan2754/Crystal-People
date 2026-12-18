import { supabase } from './supabase';

export type Employee = { id: string; employee_id: string; full_name: string; department: string; designation: string };
export type Review = {
  id: string; employee_id: string; review_month: string; overall_score: number; comment: string; updated_at: string;
  output_quality: number; attendance: number; teamwork: number;
  output_quality_note: string | null; attendance_note: string | null; teamwork_note: string | null;
};
export type ReviewInput = Omit<Review, 'id' | 'overall_score' | 'updated_at'> & { manager_id: string };

export const currentMonth = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit' }).format(new Date()).slice(0, 7);

export async function loadTeam() {
  const [people, reviews] = await Promise.all([
    supabase.from('user_profiles').select('id, employee_id, full_name, department, designation').eq('role', 'employee').order('full_name'),
    supabase.from('performance_reviews').select('*').order('review_month', { ascending: false }).limit(1000),
  ]);
  if (people.error || reviews.error) throw new Error('load_failed');
  return { employees: people.data as Employee[], reviews: reviews.data as Review[] };
}

export async function saveReview(input: ReviewInput, existing?: Review) {
  const table = supabase.from('performance_reviews');
  const { data, error } = existing
    ? await table.update(input).eq('id', existing.id).eq('updated_at', existing.updated_at).select('id')
    : await table.insert(input).select('id');
  if (error?.code === '23505') throw new Error('A review for this month already exists. Close the form and reopen it.');
  if (error) throw new Error('Could not save the review. Try again.');
  if (!data.length) throw new Error('This review changed since you opened it. Close the form and reopen it.');
}
