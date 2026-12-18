import { createClient } from '@supabase/supabase-js';

const db = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

const names = ['Aarav Mehta','Diya Sharma','Kabir Rao','Ananya Iyer','Vivaan Kapoor','Isha Nair','Arjun Bose','Meera Joshi','Rohan Das','Sara Khan',
  'Dev Malhotra','Nisha Pillai','Aditya Sen','Priya Menon','Karan Bhatia','Tara Ghosh','Neil Fernandes','Ritika Jain','Sameer Ali','Pooja Reddy'];
const teams = [['Engineering','Software Engineer'],['Marketing','Marketing Specialist'],['Human Resources','HR Associate'],['Sales','Sales Executive'],['Operations','Operations Analyst']];
// [output, attendance, teamwork], oldest month first
const trends = [
  [[3,4,3],[4,4,3],[5,4,4]], // improving
  [[5,5,4],[4,4,4],[4,3,3]], // declining
  [[4,4,4],[4,4,4],[4,4,4]], // steady
  [[3,5,2],[3,5,3],[3,5,3]], // teamwork gap
];
const comments = [
  'Clear progress this month. Keep sharing updates early.',
  'Some deadlines slipped. Let us plan weekly priorities together.',
  'Reliable and consistent delivery. Try leading one team discussion.',
  'Dependable attendance. Involve teammates sooner on shared work.',
];

const { data: list, error: listError } = await db.auth.admin.listUsers({ perPage: 1000 });
if (listError) throw listError;

async function ensureUser(email: string, password: string, profile: Record<string, string>) {
  let id = list.users.find((u) => u.email === email)?.id;
  if (!id) {
    const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    id = data.user.id;
  }
  const { error } = await db.from('user_profiles').upsert({ id, email, ...profile });
  if (error) throw error;
  return id;
}

const managerId = await ensureUser('manager@crystalgroup.com', 'manager123', {
  employee_id: 'CG-M01', full_name: 'Neha Verma', role: 'manager',
  department: 'Human Resources', designation: 'People Manager', joining_date: '2020-04-01',
});

const now = new Date();
const month = (back: number) =>
  new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1)).toISOString().slice(0, 10);

for (const [i, full_name] of names.entries()) {
  const [department, designation] = teams[i % teams.length];
  const id = await ensureUser(`employee${i + 1}@crystalgroup.com`, 'employee123', {
    employee_id: `CG-${String(i + 1).padStart(3, '0')}`, full_name, role: 'employee',
    department, designation, joining_date: `2023-${String((i % 12) + 1).padStart(2, '0')}-10`,
  });
  const t = i % trends.length;
  // the last 3 months for everyone; the current month only for the first 12
  const rows = [3, 2, 1, ...(i < 12 ? [0] : [])].map((back) => {
    const [output_quality, attendance, teamwork] = trends[t][Math.max(0, 2 - back)];
    return { employee_id: id, manager_id: managerId, review_month: month(back),
      output_quality, attendance, teamwork, comment: comments[t] };
  });
  const { error } = await db.from('performance_reviews')
    .upsert(rows, { onConflict: 'employee_id,review_month', ignoreDuplicates: true });
  if (error) throw error;
}
console.log('Seeded 1 manager and 20 employees.');
