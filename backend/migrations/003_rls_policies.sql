-- Phase 1: Supabase Row Level Security (RLS) Policies (Hardened)

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospital_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper: check if the current authenticated JWT user is an approved staff member of a hospital
CREATE OR REPLACE FUNCTION public.is_approved_staff_for_hospital(target_hospital_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.hospital_staff hs
        WHERE hs.user_id = auth.uid()
          AND hs.hospital_id = target_hospital_id
          AND hs.approval_status = 'approved'
    );
$$;

REVOKE ALL ON FUNCTION public.is_approved_staff_for_hospital(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_approved_staff_for_hospital(UUID) TO authenticated, service_role;

-- Helper: check if the current authenticated JWT user is an approved hospital_admin for a hospital
CREATE OR REPLACE FUNCTION public.is_approved_hospital_admin(target_hospital_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.hospital_staff hs
        WHERE hs.user_id = auth.uid()
          AND hs.hospital_id = target_hospital_id
          AND hs.staff_role = 'hospital_admin'
          AND hs.approval_status = 'approved'
    );
$$;

REVOKE ALL ON FUNCTION public.is_approved_hospital_admin(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_approved_hospital_admin(UUID) TO authenticated, service_role;

-- user_profiles policies (members read/update own profile; role/email/verification guarded by trigger)
DROP POLICY IF EXISTS "Users can view their own profile" ON public.user_profiles;
CREATE POLICY "Users can view their own profile"
    ON public.user_profiles
    FOR SELECT
    TO authenticated
    USING (id = auth.uid());

DROP POLICY IF EXISTS "Users can update their own profile" ON public.user_profiles;
CREATE POLICY "Users can update their own profile"
    ON public.user_profiles
    FOR UPDATE
    TO authenticated
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

-- hospitals policies (verified partner hospital directory is readable by authenticated users)
DROP POLICY IF EXISTS "Authenticated users can view verified partner hospitals" ON public.hospitals;
CREATE POLICY "Authenticated users can view verified partner hospitals"
    ON public.hospitals
    FOR SELECT
    TO authenticated
    USING (is_verified_partner = TRUE);

-- hospital_staff policies (SELECT-only for clients; all mutations occur via FastAPI service_role)
DROP POLICY IF EXISTS "Approved hospital admins can manage staff in their hospital" ON public.hospital_staff;
DROP POLICY IF EXISTS "Staff can view their own membership" ON public.hospital_staff;
CREATE POLICY "Staff can view their own membership"
    ON public.hospital_staff
    FOR SELECT
    TO authenticated
    USING (
        user_id = auth.uid()
        OR public.is_approved_staff_for_hospital(hospital_id)
    );

-- staff_invitations policies (SELECT-only for approved hospital admins; token_hash never exposed to clients)
DROP POLICY IF EXISTS "Approved hospital admins can view and create invitations" ON public.staff_invitations;
DROP POLICY IF EXISTS "Approved hospital admins can view invitations" ON public.staff_invitations;
CREATE POLICY "Approved hospital admins can view invitations"
    ON public.staff_invitations
    FOR SELECT
    TO authenticated
    USING (public.is_approved_hospital_admin(hospital_id));

REVOKE ALL ON public.staff_invitations FROM PUBLIC, anon, authenticated;
GRANT SELECT (
    id,
    hospital_id,
    email,
    full_name,
    staff_role,
    status,
    invited_by,
    expires_at,
    accepted_at,
    created_at
) ON public.staff_invitations TO authenticated;
GRANT ALL ON public.staff_invitations TO service_role;

-- audit_logs policies (SELECT-only for approved hospital_admin of that hospital; writes via service_role only)
DROP POLICY IF EXISTS "Approved hospital staff can view their hospital audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Approved hospital admins can view their hospital audit logs" ON public.audit_logs;
CREATE POLICY "Approved hospital admins can view their hospital audit logs"
    ON public.audit_logs
    FOR SELECT
    TO authenticated
    USING (
        hospital_id IS NOT NULL
        AND public.is_approved_hospital_admin(hospital_id)
    );
