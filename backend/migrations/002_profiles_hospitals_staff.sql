-- Phase 1: Core Tables for Auth, Member Profiles, Hospitals, Staff Approval, and Audit Logging

-- Automatic updated_at timestamp trigger function (pinned search_path)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- 1. User Profiles (1:1 with Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
    role public.user_role NOT NULL DEFAULT 'member',

    -- Location & PostGIS geography point (WGS84 SRID 4326) for radius donor search
    area_name TEXT,
    location extensions.GEOGRAPHY(Point, 4326),
    alert_radius_km INTEGER NOT NULL DEFAULT 5 CHECK (alert_radius_km IN (5, 10, 15)),

    -- Optional donor profile fields (Phase 2/3 onboarding & availability)
    blood_group public.blood_group_enum,
    available_to_donate BOOLEAN NOT NULL DEFAULT FALSE,
    alerts_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    donor_profile_completed BOOLEAN NOT NULL DEFAULT FALSE,
    last_donation_at TIMESTAMPTZ,

    -- Account security preferences (K02)
    sign_in_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    two_step_method TEXT NOT NULL DEFAULT 'sms' CHECK (two_step_method IN ('sms', 'email', 'none')),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Case-insensitive unique email enforcement
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_profiles_email_lower
    ON public.user_profiles (lower(email));
CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON public.user_profiles (role);
CREATE INDEX IF NOT EXISTS idx_user_profiles_donor_match
    ON public.user_profiles (blood_group, available_to_donate)
    WHERE available_to_donate = TRUE AND is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_user_profiles_location_gist
    ON public.user_profiles USING GIST (location);

DROP TRIGGER IF EXISTS trg_user_profiles_updated_at ON public.user_profiles;
CREATE TRIGGER trg_user_profiles_updated_at
    BEFORE UPDATE ON public.user_profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- Prevent authenticated/anon client roles from escalating role, altering email directly,
-- or spoofing verification/status flags. Allows service_role (backend) and
-- postgres/supabase_admin (SQL Editor / initial admin bootstrap).
CREATE OR REPLACE FUNCTION public.protect_sensitive_profile_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
    effective_role TEXT := COALESCE(NULLIF(current_setting('role', true), 'none'), current_user);
BEGIN
    IF effective_role NOT IN ('service_role', 'postgres', 'supabase_admin') THEN
        IF NEW.role IS DISTINCT FROM OLD.role THEN
            RAISE EXCEPTION 'Insufficient privileges to modify role';
        END IF;
        IF NEW.email IS DISTINCT FROM OLD.email THEN
            RAISE EXCEPTION 'Insufficient privileges to modify email directly';
        END IF;
        IF NEW.email_verified IS DISTINCT FROM OLD.email_verified THEN
            RAISE EXCEPTION 'Insufficient privileges to modify email_verified';
        END IF;
        IF NEW.phone_verified IS DISTINCT FROM OLD.phone_verified THEN
            RAISE EXCEPTION 'Insufficient privileges to modify phone_verified';
        END IF;
        IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
            RAISE EXCEPTION 'Insufficient privileges to modify is_active';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_user_profile_columns ON public.user_profiles;
CREATE TRIGGER trg_protect_user_profile_columns
    BEFORE UPDATE ON public.user_profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.protect_sensitive_profile_columns();

-- 2. Partner Hospitals
CREATE TABLE IF NOT EXISTS public.hospitals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    area TEXT NOT NULL,
    default_gate TEXT,
    location extensions.GEOGRAPHY(Point, 4326),
    default_search_radius_km INTEGER NOT NULL DEFAULT 5 CHECK (default_search_radius_km IN (5, 10, 15)),
    is_verified_partner BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hospitals_location_gist
    ON public.hospitals USING GIST (location);

DROP TRIGGER IF EXISTS trg_hospitals_updated_at ON public.hospitals;
CREATE TRIGGER trg_hospitals_updated_at
    BEFORE UPDATE ON public.hospitals
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- 3. Hospital Staff Memberships & Approval State
CREATE TABLE IF NOT EXISTS public.hospital_staff (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
    staff_role public.hospital_staff_role NOT NULL DEFAULT 'donation_desk',
    approval_status public.staff_approval_status NOT NULL DEFAULT 'pending_approval',
    invited_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    approved_at TIMESTAMPTZ,
    rejection_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_hospital_staff_no_self_approval
        CHECK (approved_by IS NULL OR approved_by <> user_id),
    CONSTRAINT chk_hospital_staff_approved_at_required
        CHECK (approval_status <> 'approved' OR approved_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_hospital_staff_hospital_status
    ON public.hospital_staff (hospital_id, approval_status);

DROP TRIGGER IF EXISTS trg_hospital_staff_updated_at ON public.hospital_staff;
CREATE TRIGGER trg_hospital_staff_updated_at
    BEFORE UPDATE ON public.hospital_staff
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- 4. Invitation-Only Hospital Staff Invitations (stores SHA-256 hash of token only)
CREATE TABLE IF NOT EXISTS public.staff_invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT,
    staff_role public.hospital_staff_role NOT NULL DEFAULT 'donation_desk',
    token_hash TEXT NOT NULL UNIQUE,
    status public.invitation_status NOT NULL DEFAULT 'pending',
    invited_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    accepted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_staff_invitations_expiry_after_create
        CHECK (expires_at > created_at)
);

CREATE INDEX IF NOT EXISTS idx_staff_invitations_email_status
    ON public.staff_invitations (lower(email), status);

-- Prevent duplicate pending invitations for the same email at the same hospital
CREATE UNIQUE INDEX IF NOT EXISTS idx_staff_invitations_one_pending_per_email
    ON public.staff_invitations (hospital_id, lower(email))
    WHERE status = 'pending';

-- 5. Security & Operations Audit Log
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_user_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    hospital_id UUID REFERENCES public.hospitals(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address INET,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_hospital_created
    ON public.audit_logs (hospital_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_created
    ON public.audit_logs (actor_user_id, created_at DESC);

-- 6. PostGIS Nearby Eligible Donor Helper (foundation for future donor search phase;
-- restricted exclusively to service_role so clients cannot call it via PostgREST RPC)
CREATE OR REPLACE FUNCTION public.find_nearby_available_donors(
    origin_lat DOUBLE PRECISION,
    origin_lng DOUBLE PRECISION,
    radius_km INTEGER DEFAULT 5,
    target_blood_group public.blood_group_enum DEFAULT NULL
)
RETURNS TABLE (
    donor_id UUID,
    display_name TEXT,
    blood_group public.blood_group_enum,
    area_name TEXT,
    distance_meters DOUBLE PRECISION
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, extensions
AS $$
    SELECT
        up.id AS donor_id,
        split_part(up.full_name, ' ', 1) ||
            CASE
                WHEN position(' ' in trim(up.full_name)) > 0
                THEN ' ' || left(split_part(trim(up.full_name), ' ', 2), 1) || '.'
                ELSE ''
            END AS display_name,
        up.blood_group,
        up.area_name,
        ST_Distance(
            up.location,
            ST_SetSRID(ST_MakePoint(origin_lng, origin_lat), 4326)::extensions.geography
        ) AS distance_meters
    FROM public.user_profiles up
    WHERE up.available_to_donate = TRUE
      AND up.is_active = TRUE
      AND up.location IS NOT NULL
      AND (target_blood_group IS NULL OR up.blood_group = target_blood_group)
      AND ST_DWithin(
          up.location,
          ST_SetSRID(ST_MakePoint(origin_lng, origin_lat), 4326)::extensions.geography,
          GREATEST(1, LEAST(radius_km, 50)) * 1000
      )
    ORDER BY distance_meters ASC;
$$;

REVOKE ALL ON FUNCTION public.find_nearby_available_donors(
    DOUBLE PRECISION,
    DOUBLE PRECISION,
    INTEGER,
    public.blood_group_enum
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.find_nearby_available_donors(
    DOUBLE PRECISION,
    DOUBLE PRECISION,
    INTEGER,
    public.blood_group_enum
) TO service_role;
