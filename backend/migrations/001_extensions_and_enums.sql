-- Phase 1: Extensions and Domain Enums for BloodFlow (Supabase PostgreSQL 17 + PostGIS)

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- Platform-wide account role.
-- Members use a single account for both donating and requesting blood.
-- Hospital staff accounts are invitation-only and never self-registered.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_type t
        WHERE t.typname = 'user_role'
          AND t.typnamespace = 'public'::regnamespace
    ) THEN
        CREATE TYPE public.user_role AS ENUM (
            'member',
            'hospital_staff',
            'hospital_admin',
            'platform_admin'
        );
    END IF;
END;
$$;

-- Granular hospital desk role inside an assigned hospital.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_type t
        WHERE t.typname = 'hospital_staff_role'
          AND t.typnamespace = 'public'::regnamespace
    ) THEN
        CREATE TYPE public.hospital_staff_role AS ENUM (
            'hospital_admin',
            'verification_officer',
            'donation_desk'
        );
    END IF;
END;
$$;

-- Approval lifecycle for hospital staff before accessing hospital dashboard APIs.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_type t
        WHERE t.typname = 'staff_approval_status'
          AND t.typnamespace = 'public'::regnamespace
    ) THEN
        CREATE TYPE public.staff_approval_status AS ENUM (
            'invited',
            'pending_approval',
            'approved',
            'rejected',
            'suspended'
        );
    END IF;
END;
$$;

-- Invitation lifecycle for hospital staff onboarding.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_type t
        WHERE t.typname = 'invitation_status'
          AND t.typnamespace = 'public'::regnamespace
    ) THEN
        CREATE TYPE public.invitation_status AS ENUM (
            'pending',
            'accepted',
            'expired',
            'revoked'
        );
    END IF;
END;
$$;

-- Supported ABO/Rh blood groups.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_type t
        WHERE t.typname = 'blood_group_enum'
          AND t.typnamespace = 'public'::regnamespace
    ) THEN
        CREATE TYPE public.blood_group_enum AS ENUM (
            'A+',
            'A-',
            'B+',
            'B-',
            'O+',
            'O-',
            'AB+',
            'AB-'
        );
    END IF;
END;
$$;
