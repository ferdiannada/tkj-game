# DESIGN.md: Simulasi Rakit PC SMK Al Azhar Sempu (TJKT)

## Design Read
Reading this as: Multiplayer 2D high-detail educational PC-building competition and school promotion web application for **SMK Al Azhar Sempu (Jurusan TJKT)** aimed at SMP students and teachers, in a **bright modern computer-workshop studio** style, dial **ENERGY 2 / RHYTHM 2 / MOTION 2**.

## Dials
Dial: ENERGY 2 / RHYTHM 2 / MOTION 2

## Brand Identity
- **School**: SMK Al Azhar Sempu
- **Department**: Jurusan TJKT (Teknik Jaringan Komputer dan Telekomunikasi)
- **Visual Metaphor**: Bright sunlit school hardware laboratory and anodized aluminum ESD workbench where precision cutaway PC components snap cleanly into an open chassis.
- **Identity Motif**: Technical PCB corner brackets, tabular numeric readouts (`font-variant-numeric: tabular-nums`), and a precision 2D cutaway workbench stage.

## Color Palette (Max 2 Core + 1 Accent + Neutrals, WCAG AA Verified)
- **Neutral Base**:
  - Lab Canvas (`--bg-lab`): `#F4F5F7`
  - Workbench Card (`--bg-surface`): `#FFFFFF`
  - Recessed Aluminum Tray (`--bg-tray`): `#E8ECF1`
  - Subtle Divider (`--border-subtle`): `#CBD3DE`
  - Interactive Control Border (`--border-control`): `#526074` (6.39:1 on white)
  - Primary Ink (`--ink-primary`): `#111827` (16.26:1 on lab, 17.74:1 on white)
  - Secondary Ink (`--ink-secondary`): `#424D5E` (7.84:1 on lab, 8.55:1 on white)
- **Core Color 1 (PCB Solder-Mask Emerald)**:
  - Primary (`--brand-emerald`): `#0F6B4A` (6.52:1 with `#FFFFFF` text)
  - Hover (`--brand-emerald-dark`): `#0A5037`
  - Soft Surface (`--brand-emerald-tint`): `#E3F3EC` (5.68:1 with `#0F6B4A` text)
- **Core Color 2 (Technical Steel Frame)**:
  - Steel Dark (`--steel-900`): `#1B2432` (14.92:1 with `#F8FAFC` text; used strictly for projector stage header / 3D studio frame bar)
- **Deliberate Accent (Copper / Safety Amber)**:
  - Accent (`--accent-copper`): `#B45309` (5.02:1 with `#FFFFFF` text; used sparingly for active step highlight, Rank #1 trophy, and timer urgency)
  - Soft Accent Surface (`--accent-amber-tint`): `#FEF3C7` (6.37:1 with `#92400E` text)
- **Semantic Status (Always paired with text + icon)**:
  - Success (`--status-ok`): `#116944` on `#DCFCE7` (6.11:1)
  - Error (`--status-err`): `#B91C1C` on `#FEE2E2` (5.30:1)

## Typography
- **Display & UI Sans**: `'Plus Jakarta Sans', system-ui, -apple-system, sans-serif` (chosen for crisp Indonesian readability, approachable warmth for SMP students, and clear geometric weight contrast on projector screens).
- **Technical Specs / Room Codes**: `'JetBrains Mono', ui-monospace, monospace` (used strictly for 6-character room codes, hardware clock/wattage specs, and tabular countdown timers).

## Elevation, Radius, Motion
- **Radius**: Controlled technical corner system (`6px` small chips, `10px` inputs/buttons, `14px` cards/workbench panels). Never pill-shaped everywhere.
- **Shadow**: Subtle grounding border (`1px solid var(--border-subtle)`) on flat workbench panels; elevation shadow strictly on the active workbench stage frame and native `<dialog>` overlays.
- **Motion**: Crisp 2D part snap-in animation and spinning fans when PC boots (`prefers-reduced-motion` honored). No endless decorative bounce/pulse loops.
