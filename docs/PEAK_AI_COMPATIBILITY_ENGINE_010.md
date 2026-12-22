# PEAK AI COMPATIBILITY ENGINE — CD-010

## 1. Deterministic Specification Verification (`src/lib/chatbot/compatibility.ts`)
Mechanical compatibility is **never** decided by an LLM. `evaluateComponentCompatibility(baseBike, component)` evaluates verified catalogue specifications across:
- Wheel diameter (`29"`, `27.5"`, `26"`, `24"`, `Mullet`)
- Axle / hub spacing (`Boost 148x12`, `110x15`, `DH 157x12`, `QR`)
- Suspension fork travel tolerance (`±20mm` vs frame travel)
- Drivetrain speeds (`12-speed`, `11-speed`, etc.)
- Cockpit handlebar/stem clamp diameter (`35mm` vs `31.8mm`)
- Hydraulic disc brake mounts & standard `9/16"` MTB pedal threads

## 2. Three-State Output Contract
- `COMPATIBLE` — verified against sufficient specifications.
- `INCOMPATIBLE` — known technical conflict detected (excluded from basket addition).
- `UNVERIFIED` — insufficient specification data; **never** converted to `COMPATIBLE`.

Every result includes an explicit safety disclaimer reminding customers that automated spec checks do not replace a qualified Peak Bikes mechanic inspection.
