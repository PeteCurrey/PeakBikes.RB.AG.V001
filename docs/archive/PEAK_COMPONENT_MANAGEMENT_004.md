# Peak Bikes — Component Management 004

**Document ID:** `PEAK_COMPONENT_MANAGEMENT_004`

- Implemented `bike_components` and `POST /api/account/bikes/[id]/components`.
- Supports `fork`, `rear_shock`, `brakes`, `drivetrain`, `wheels`, `tyres`, `dropper_post`, `handlebars`, `saddle`, and `other`.
- Replacing an active component marks the previous record `status = 'replaced'` with `replaced_at` and `replaced_by_component_id`, preserving complete historical configuration for future compatibility & AI Pit Crew analysis.
