-- Migration 202612220002: Service Ecosystem Operationalisation (Directive 017)
-- Depends on: 202612220001_services_workshop_mobile_bookings.sql
-- Forward-only, idempotent migration. Do NOT modify or replay 202612220001.
-- Do NOT apply directly to production without explicit owner review and approval.

-- ============================================================================
-- PART A: Extend service_catalog & service_plans for full DB-driven config
-- ============================================================================

alter table public.service_catalog
  add column if not exists pricing_mode text not null default 'quote_only'
    check (pricing_mode in ('fixed', 'starting_from', 'subject_to_inspection', 'quote_only')),
  add column if not exists inclusions_json jsonb not null default '[]'::jsonb,
  add column if not exists exclusions_json jsonb not null default '[]'::jsonb,
  add column if not exists booking_requirements text;

alter table public.service_plans
  add column if not exists pricing_mode text not null default 'quote_only'
    check (pricing_mode in ('fixed', 'starting_from', 'subject_to_inspection', 'quote_only'));

-- ============================================================================
-- PART B: Extend service_bookings statuses ('rejected') & parts_used_summary
-- ============================================================================

alter table public.service_bookings
  drop constraint if exists service_bookings_status_check;

alter table public.service_bookings
  add constraint service_bookings_status_check check (
    status in (
      'pending_review',
      'confirmed',
      'in_progress',
      'completed',
      'cancelled',
      'rescheduled',
      'rejected'
    )
  );

alter table public.service_bookings
  add column if not exists parts_used_summary text;

-- Update duplicate guard partial index to also exclude rejected bookings
drop index if exists idx_service_bookings_duplicate_guard;
create unique index idx_service_bookings_duplicate_guard
  on public.service_bookings (duplicate_guard_key)
  where duplicate_guard_key is not null and status not in ('cancelled', 'completed', 'rejected');

-- ============================================================================
-- PART C: Seed authoritative service_catalog rows (15 baseline services)
-- Prices & durations remain NULL (is_price_confirmed = false) until approved
-- by an administrator in /admin/services.
-- ============================================================================

insert into public.service_catalog (
  category_id,
  slug,
  name,
  short_description,
  symptoms_or_reasons,
  work_involved,
  supported_bike_types,
  operation_mode,
  workshop_capability_verified,
  mobile_capability_verified,
  parts_included,
  parts_note,
  pricing_mode,
  workshop_price_gbp,
  mobile_price_gbp,
  is_price_confirmed,
  estimated_duration_minutes,
  is_duration_confirmed,
  limitations,
  inclusions_json,
  exclusions_json,
  sort_order,
  is_active
)
select
  (select id from public.service_categories where slug = v.category_slug limit 1),
  v.slug,
  v.name,
  v.short_description,
  v.symptoms_or_reasons,
  v.work_involved,
  v.supported_bike_types,
  v.operation_mode,
  v.workshop_capability_verified,
  v.mobile_capability_verified,
  false,
  v.parts_note,
  'quote_only',
  null,
  null,
  false,
  null,
  false,
  v.limitations,
  v.inclusions_json,
  v.exclusions_json,
  v.sort_order,
  true
from (
  values
    (
      'tyres-wheels',
      'puncture-and-tyre-replacement',
      'Punctures & Tyre Replacement',
      'Inner tube replacement, tyre fitting, rim tape check, and carcass inspection.',
      'Flat tyre, slow leak, perished sidewalls, or upgrading to seasonal trail/road tyres.',
      'Wheel removal, tyre/tube inspection for embedded debris, rim tape check, new tube or tyre installation, and pressure setting.',
      array['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike', 'kids'],
      'both',
      true,
      true,
      'Tubes, tyres, and rim tape are charged separately if required.',
      null,
      '["Wheel removal & refitting","Tyre carcass & rim tape inspection","Pressure setting to rider preference"]'::jsonb,
      '["Replacement inner tubes, tyres, and rim tape"]'::jsonb,
      1
    ),
    (
      'brakes',
      'brake-servicing-and-pad-replacement',
      'Brake Servicing & Pad Replacement',
      'Pad wear inspection, pad replacement, caliper centring, and rotor trueing check.',
      'Squealing brakes, reduced stopping power, rubbing rotors, or worn pads.',
      'Caliper cleaning, piston reset, pad fitting (parts extra), rotor truing check, and lever/cable adjustment.',
      array['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike', 'kids'],
      'both',
      true,
      true,
      'Brake pads, rotors, and cables are charged separately.',
      null,
      '["Caliper clean & piston reset","Pad wear inspection & fitting labour","Rotor truing check & caliper alignment"]'::jsonb,
      '["Replacement brake pads, rotors, and cables","Hydraulic fluid bleed"]'::jsonb,
      2
    ),
    (
      'brakes',
      'hydraulic-brake-bleeding',
      'Hydraulic Brake Bleeding',
      'Fluid flush and air bleed for supported mineral oil and DOT hydraulic systems.',
      'Spongy brake lever, lever pulling to the bar, or inconsistent bite point.',
      'System-specific bleed using manufacturer-compatible mineral oil or DOT fluid, pad contamination check, and lever feel verification.',
      array['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike'],
      'both',
      true,
      true,
      'Supported for Shimano, SRAM, and Magura systems. Specialist bleed kits or contaminated pads charged separately.',
      'Obsolete or proprietary brake systems requiring workshop-only parts remain workshop-only.',
      '["System air bleed & fluid flush labour","Pad contamination inspection","Lever bite-point verification"]'::jsonb,
      '["Replacement brake pads, hoses, or olives/barbs"]'::jsonb,
      3
    ),
    (
      'drivetrain',
      'gear-indexing-and-drivetrain-repairs',
      'Gear Indexing & Drivetrain Repairs',
      'Front and rear derailleur tuning, hanger alignment check, and cable adjustment.',
      'Skipping gears, chain dropping, sluggish shifting, or noisy drivetrain.',
      'Derailleur hanger alignment check, limit screw and B-tension setup, cable tension/indexing calibration, and electronic micro-adjust where applicable.',
      array['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike', 'kids'],
      'both',
      true,
      true,
      'Replacement hangers, cables, or housings are quoted separately.',
      null,
      '["Derailleur hanger alignment check","Limit screw & B-tension calibration","Indexing & electronic micro-adjust"]'::jsonb,
      '["Replacement derailleur hangers, cables, and housings"]'::jsonb,
      4
    ),
    (
      'drivetrain',
      'chain-cassette-and-chainring-replacement',
      'Chain, Cassette & Chainring Replacement',
      'Drivetrain wear measurement and replacement of worn chains, cassettes, and chainrings.',
      'Chain jumping under load, visible shark-fin cassette teeth, or chain wear exceeding 0.5% / 0.75%.',
      'Wear gauge inspection, removal of worn drivetrain parts, fitting and sizing new chain/cassette/chainring, and full gear re-index.',
      array['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike'],
      'both',
      true,
      true,
      'Chains, cassettes, chainrings, and quick-links are charged separately.',
      null,
      '["Chain elongation measurement","Removal & fitting of supplied drivetrain parts","Full post-fit gear re-index"]'::jsonb,
      '["Chains, cassettes, chainrings, and quick-links"]'::jsonb,
      5
    ),
    (
      'tyres-wheels',
      'wheel-repairs-and-truing',
      'Wheel Repairs & Truing',
      'Lateral/radial truing, spoke replacement, and spoke tension balancing.',
      'Wobbly wheel, broken spoke, uneven brake rub, or loose spokes after a heavy impact.',
      'Wheel truing in precision stand, spoke tension assessment, and individual spoke replacement where rim integrity is sound.',
      array['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike', 'kids'],
      'both',
      true,
      true,
      'Replacement spokes, nipples, and rim tape are charged separately.',
      'Full custom wheel builds and badly buckled rim replacements are workshop-only.',
      '["Lateral & radial truing","Spoke tension check","Individual spoke replacement labour"]'::jsonb,
      '["Replacement spokes, nipples, rims, and full wheel rebuilds"]'::jsonb,
      6
    ),
    (
      'bearings-chassis',
      'bearing-and-headset-maintenance',
      'Bearing & Headset Maintenance',
      'Headset strip, clean, re-grease, and bearing replacement.',
      'Knocking or play in the steering, stiff/notchy bars, or creaking from the head tube.',
      'Stem and fork drop, bearing inspection, cup cleaning, fresh waterproof grease, or new cartridge bearing fitting.',
      array['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike'],
      'both',
      true,
      true,
      'Replacement headset bearings or crown races are charged separately.',
      'Internal cable-routed integrated cockpit headset replacements are workshop-only.',
      '["Headset strip & bearing inspection","Cup cleaning & waterproof re-grease","Preload & torque setup"]'::jsonb,
      '["Replacement cartridge bearings & crown races","Integrated internal-routed cockpit rebuilds (workshop-only)"]'::jsonb,
      7
    ),
    (
      'bearings-chassis',
      'bottom-bracket-servicing',
      'Bottom Bracket Servicing & Replacement',
      'Crankset removal, bottom bracket inspection, cleaning, or replacement.',
      'Creaking under pedalling load, rough crank rotation, or lateral crank play.',
      'Crank removal, BB shell cleaning and inspection, thread/press-fit assessment, and installation of replacement BB if required.',
      array['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike'],
      'workshop_only',
      true,
      false,
      'Replacement bottom brackets are charged separately.',
      'Press-fit extraction, BB shell facing/chasing, and seized BB removal require our Chesterfield workshop.',
      '["Crankset removal & torque refit","BB shell clean & thread/press-fit check","Replacement BB fitting labour"]'::jsonb,
      '["Replacement bottom bracket units & bearings"]'::jsonb,
      8
    ),
    (
      'tyres-wheels',
      'tubeless-setup-and-sealant-refresh',
      'Tubeless Setup & Sealant Refresh',
      'Tubeless rim taping, valve installation, tyre seating, and sealant top-up.',
      'Converting to tubeless, dried-out sealant, leaking valve core, or seating a stubborn tyre.',
      'Rim bed cleaning, tubeless tape application, valve fitting, compressor seating, and sealant injection.',
      array['mtb', 'emtb', 'road', 'gravel'],
      'both',
      true,
      true,
      'Tubeless tape, valves, inserts, and sealant are charged separately.',
      null,
      '["Rim bed clean & tape/valve check","Tyre seating & bead inflation","Sealant refresh labour"]'::jsonb,
      '["Tubeless tape, valves, tyre inserts, and sealant"]'::jsonb,
      9
    ),
    (
      'suspension',
      'suspension-servicing-and-setup',
      'Suspension Servicing (Subject to Workshop Capability)',
      'Fork lower-leg service, air-can service, and sag/rebound setup where tooling is confirmed.',
      'Stiction, dry seals, oil weeping on stanchions, or harsh bottom-out.',
      'Initial inspection of stanchions and seals, lower-leg or air-can service where supported in-house, or referral to authorised suspension centre for full damper rebuilds.',
      array['mtb', 'emtb', 'gravel'],
      'workshop_only',
      false,
      false,
      'Seal kits, wiper seals, and suspension oils are quoted separately.',
      'Workshop-only. Specialist damper rebuilds and nitrogen-charged shocks are confirmed upon model inspection.',
      '["Stanchion, seal & air-pressure inspection","Sag & rebound baseline setup"]'::jsonb,
      '["Seal kits, oils, and specialist nitrogen damper rebuilds"]'::jsonb,
      10
    ),
    (
      'ebike-assembly',
      'ebike-mechanical-maintenance',
      'E-Bike Mechanical Maintenance',
      'Drivetrain, brake, wheel, and chassis servicing tailored for heavier electric bikes.',
      'Accelerated chain/pad wear from motor torque, brake rub, or wheel spoke tension loss.',
      'E-bike rated mechanical inspection, brake/drivetrain/wheel servicing, and torque checks. Does not cover unauthorised motor tampering or unsupported proprietary firmware.',
      array['emtb', 'ebike'],
      'both',
      true,
      true,
      'E-bike rated chains, pads, and rotors are charged separately.',
      'Electrical diagnostics and firmware updates are only offered for verified supported drive systems.',
      '["E-bike mechanical safety & torque check","Brake, drivetrain & spoke tension inspection"]'::jsonb,
      '["E-bike rated consumables & proprietary motor firmware updates"]'::jsonb,
      11
    ),
    (
      'ebike-assembly',
      'component-installation',
      'Component Installation',
      'Professional fitting of customer-supplied or Peak Bikes components.',
      'Upgrading handlebars, stems, dropper posts, saddles, pedals, brakes, or drivetrain parts.',
      'Compatibility check, removal of existing component, installation to manufacturer torque spec, and functional testing.',
      array['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike', 'kids'],
      'both',
      true,
      true,
      'Components and any required adapters/cables are charged separately.',
      'Full internal-routed frame builds or steerer cutting with press-fit work may require the workshop.',
      '["Compatibility check","Removal of old component & torque-spec install","Functional safety test"]'::jsonb,
      '["Components, adapters, cables, and hoses"]'::jsonb,
      12
    ),
    (
      'ebike-assembly',
      'new-bicycle-assembly',
      'New Bicycle Assembly (PDI)',
      'Full assembly and safety pre-delivery inspection for boxed or direct-to-rider bikes.',
      'Bought a bike online or boxed and want it safely assembled, indexed, and torqued.',
      'Unboxing, frame inspection, cockpit/wheel/drivetrain assembly, brake alignment, gear indexing, torque verification, and safety sign-off.',
      array['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike', 'kids'],
      'both',
      true,
      true,
      'Packaging disposal and any missing manufacturer hardware noted on inspection.',
      null,
      '["Unboxing & frame inspection","Full assembly, brake alignment & gear indexing","Critical fastener torque verification & PDI sign-off"]'::jsonb,
      '["Missing manufacturer hardware or damaged-in-transit parts"]'::jsonb,
      13
    ),
    (
      'ebike-assembly',
      'bicycle-safety-inspections',
      'Bicycle Safety Inspections (M-Check)',
      'Comprehensive mechanical safety check for peace of mind before riding or buying.',
      'Bike has been stored for a long time, after a crash, or before a sportive/trail trip.',
      'Full M-check across frame, fork, wheels, tyres, brakes, drivetrain, and critical fastener torque.',
      array['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike', 'kids'],
      'both',
      true,
      true,
      'Inspection labour only; remedial work is quoted separately.',
      null,
      '["Full M-check across frame, wheels, brakes & drivetrain","Critical bolt torque verification","Written safety findings"]'::jsonb,
      '["Remedial repair labour & replacement parts"]'::jsonb,
      14
    ),
    (
      'bearings-chassis',
      'general-mechanical-diagnostics',
      'General Mechanical Diagnostics',
      'Structured troubleshooting for persistent creaks, clicks, handling issues, or wear.',
      'Mystery creak under load, intermittent shifting fault, or vibration under braking.',
      'Systematic isolation of drivetrain, cockpit, bottom bracket, wheel, and suspension interfaces with written findings.',
      array['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike'],
      'both',
      true,
      true,
      'Diagnostic assessment only; repair work is quoted once root cause is identified.',
      null,
      '["Systematic isolation of noise or mechanical fault","Written diagnostic findings & repair quote"]'::jsonb,
      '["Remedial repair labour & replacement parts"]'::jsonb,
      15
    )
) as v(
  category_slug,
  slug,
  name,
  short_description,
  symptoms_or_reasons,
  work_involved,
  supported_bike_types,
  operation_mode,
  workshop_capability_verified,
  mobile_capability_verified,
  parts_note,
  limitations,
  inclusions_json,
  exclusions_json,
  sort_order
)
on conflict (slug) do nothing;
