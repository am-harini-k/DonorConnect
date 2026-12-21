-- Phase 1: Development Seed for Partner Hospitals (matching frontend mockData.js)
-- Safe/idempotent upsert using unique slug.

INSERT INTO public.hospitals (slug, name, address, area, default_gate, location, default_search_radius_km, is_verified_partner)
VALUES
    (
        'bayview-hospital',
        'Bayview Hospital',
        'Mission Street, White Town, Puducherry',
        'White Town, Puducherry',
        'Gate 2',
        extensions.ST_SetSRID(extensions.ST_MakePoint(79.8336, 11.9338), 4326)::extensions.geography,
        5,
        TRUE
    ),
    (
        'city-medical-centre',
        'City Medical Centre',
        'Anna Salai, Near Bus Stand, Puducherry',
        'Anna Salai, Puducherry',
        'Main Block B',
        extensions.ST_SetSRID(extensions.ST_MakePoint(79.8194, 11.9355), 4326)::extensions.geography,
        5,
        TRUE
    ),
    (
        'coastal-hospital',
        'Coastal Hospital',
        'East Coast Road, Lawspet, Puducherry',
        'Lawspet, Puducherry',
        'East Wing Reception',
        extensions.ST_SetSRID(extensions.ST_MakePoint(79.8129, 11.9562), 4326)::extensions.geography,
        5,
        TRUE
    )
ON CONFLICT (slug) DO NOTHING;
