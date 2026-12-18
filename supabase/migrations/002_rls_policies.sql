
-- 1. Enable Row Level Security
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.performance_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_performance_insights ENABLE ROW LEVEL SECURITY;

-- 2. Create manager verification function
CREATE OR REPLACE FUNCTION public.is_manager()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_profiles
    WHERE id = (SELECT auth.uid())
      AND role = 'manager'
  );
$$;

-- 3. Set permissions
REVOKE ALL ON public.user_profiles,
  public.performance_reviews,
  public.ai_performance_insights
FROM anon, authenticated;

GRANT SELECT ON public.user_profiles,
  public.performance_reviews,
  public.ai_performance_insights
TO authenticated;

GRANT INSERT, UPDATE ON public.performance_reviews
TO authenticated;

GRANT ALL ON public.user_profiles,
  public.performance_reviews,
  public.ai_performance_insights
TO service_role;

-- 4. Remove existing policies before recreating them
DROP POLICY IF EXISTS profiles_read ON public.user_profiles;
DROP POLICY IF EXISTS reviews_read ON public.performance_reviews;
DROP POLICY IF EXISTS reviews_insert ON public.performance_reviews;
DROP POLICY IF EXISTS reviews_update ON public.performance_reviews;
DROP POLICY IF EXISTS insights_read_own ON public.ai_performance_insights;

-- 5. Profile read policy
CREATE POLICY profiles_read
ON public.user_profiles
FOR SELECT TO authenticated
USING (
  id = (SELECT auth.uid())
  OR public.is_manager()
);

-- 6. Performance review read policy
CREATE POLICY reviews_read
ON public.performance_reviews
FOR SELECT TO authenticated
USING (
  employee_id = (SELECT auth.uid())
  OR public.is_manager()
);

-- 7. Manager can insert reviews
CREATE POLICY reviews_insert
ON public.performance_reviews
FOR INSERT TO authenticated
WITH CHECK (
  public.is_manager()
  AND manager_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1
    FROM public.user_profiles p
    WHERE p.id = performance_reviews.employee_id
      AND p.role = 'employee'
  )
);

-- 8. Manager can update reviews
CREATE POLICY reviews_update
ON public.performance_reviews
FOR UPDATE TO authenticated
USING (public.is_manager())
WITH CHECK (
  public.is_manager()
  AND manager_id = (SELECT auth.uid())
);

-- 9. Employees can read their own AI insights
CREATE POLICY insights_read_own
ON public.ai_performance_insights
FOR SELECT TO authenticated
USING (
  employee_id = (SELECT auth.uid())
);
