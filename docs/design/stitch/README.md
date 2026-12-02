# Ghost Studio — Stitch Design System & Exports (Phase 1 MVP)

This directory stores the real **Google Stitch CLI (`v0.13.0`)** project metadata, shared Design System, generated screens, canonical URLs, HTML/PNG exports, and extracted design tokens for **Ghost Studio — Team Introduction Website (Phase 1 MVP)**.

## Stitch Project & Design System

| Artifact | Value |
|---|---|
| **Stitch CLI Version** | `0.13.0` (`GEMINI_3_8_FLASH`) |
| **Project Title** | `Ghost Studio — Team Introduction (Phase 1 MVP)` |
| **Project ID** | `14439619491618225047` (`projects/14439619491618225047`) |
| **Project URL** | `https://stitch.google.com/projects/14439619491618225047` |
| **Design System ID** | `assets/6527125714836338290` (`Ghost Studio MVP Design System`) |
| **Color Mode / Fonts / Roundness** | `LIGHT`, Headline `PLUS_JAKARTA_SANS`, Body `INTER`, `ROUND_TWELVE` |

## Generated Screens

| Name | Screen ID | Device | Canonical Stitch URL | Exports |
|---|---|---|---|---|
| **Desktop Landing & Grid** | `e04c199b321d49bc94ca8f51bf54da3e` | `DESKTOP` | `https://stitch.google.com/projects/14439619491618225047?node-id=e04c199b321d49bc94ca8f51bf54da3e` | `exports/desktop/e04c199b321d49bc94ca8f51bf54da3e.{html,png}` |
| **Detail Modal & UI States** | `51ef31da670e4772a77d3537c7bad0d6` | `DESKTOP` | `https://stitch.google.com/projects/14439619491618225047?node-id=51ef31da670e4772a77d3537c7bad0d6` | `exports/modal/51ef31da670e4772a77d3537c7bad0d6.{html,png}` |
| **Mobile Responsive** | `bc480b07e5c740b9bfd6304b4bb4dde0` | `MOBILE` | `https://stitch.google.com/projects/14439619491618225047?node-id=bc480b07e5c740b9bfd6304b4bb4dde0` | `exports/mobile/bc480b07e5c740b9bfd6304b4bb4dde0.{html,png}` |

## Prompts Used

1. **Desktop (`e04c199b321d49bc94ca8f51bf54da3e`)**:
   > Modern minimalist tech studio team introduction website for 'Ghost Studio' in Vietnamese on desktop (1280x800). Light canvas (#F8FAFC), crisp white cards (#FFFFFF), subtle slate border (#E2E8F0), dark slate ink (#0F172A), secondary slate (#475669), primary Indigo accent (#4F46E5). Top sticky Header with 'Ghost Studio' brand logo text on left, two clean nav links 'Giới thiệu' (#hero) and 'Thành viên' (#team-members) on right (no login/admin). Above-the-fold Hero/About Section (#hero): 4 role discipline pill badges (PM Indigo #312E81, BA Teal #0F766E, FE Orange #9A3412, BE Slate-Blue #1E293B), bold H1 'Ghost Studio', slogan 'Xây dựng sản phẩm số tinh gọn, minh bạch và bền vững', orientation paragraph, Indigo CTA 'Khám phá đội ngũ' -> #team-members. Team Members Section (#team-members): H2 'Đội ngũ thành viên', filter pills ('All', 'PM', 'BA', 'FE', 'BE'), 4-column card grid preview, minimal Footer.
2. **Detail Modal & States (`51ef31da670e4772a77d3537c7bad0d6`)**:
   > Centered accessible Member Detail Modal overlay (`role="dialog"`) over blurred `#F8FAFC` background showing circular role avatar, fullName, role badge pill, shortBio, skills tags, chronological experience timeline, featuredProjects list, contact links (`mailto:`, LinkedIn, GitHub — no direct contact form), Close button (`×`), plus Loading skeleton cards and Error alert card with 'Thử lại' retry button.
3. **Mobile (`bc480b07e5c740b9bfd6304b4bb4dde0`)**:
   > Responsive mobile screen (375x812) with zero horizontal overflow, single-column stacked Hero, full-width `>=44px` Indigo CTA, wrapping filter pills, 1-column vertical member card stack, and mobile bottom-sheet member detail preview.

## Design Tokens (`design-tokens.json`)

Harmonized with `frontend/public/avatars/{pm,ba,fe,be}.svg`:
- **Canvas & Surfaces**: `#F8FAFC` (canvas), `#FFFFFF` (surface), `#F1F5F9` (muted), `#E2E8F0` (border)
- **Typography**: `#0F172A` (primary ink), `#475669` (secondary), `#64748B` (muted); non-blocking system stack prioritizing `Plus Jakarta Sans` / `Inter`
- **Primary Action**: `#4F46E5` (hover `#4338CA`, focus ring `#6366F1`)
- **Role Accents**:
  - `PM`: bg `#EEF2FF`, text `#312E81`, border `#C7D2FE`
  - `BA`: bg `#F0FDFA`, text `#0F766E`, border `#99F6E4`
  - `FE`: bg `#FFF7ED`, text `#9A3412`, border `#FED7AA`
  - `BE`: bg `#EFF6FF`, text `#1E293B`, border `#BFDBFE`

## Milestone Mapping (`M2 -> M3 -> M4`)

- **M2 (#4 — Implemented now)**:
  - `Header.tsx`: Sticky bar with `Ghost Studio` brand link (not `<h1>`) and `#hero` / `#team-members` navigation links.
  - `HeroSection.tsx`: Single `<h1>` (`Ghost Studio`), slogan, orientation paragraph, 4 discipline badges (`PM`, `BA`, `FE`, `BE`), and `>=44px` CTA `<a href="#team-members">` positioned above the fold on `1280x800`.
  - `TeamMembersShell.tsx`: `<section id="team-members">` with `<h2>` and clean container slot (zero hardcoded members or fake `<article>` cards).
  - `Footer.tsx`: Minimal MVP footer (no Phase 2 contact forms or featured team projects).
- **M3 (#5, #6 — Follow-up)**:
  - Mount `<RoleFilter />` (`All`, `PM`, `BA`, `FE`, `BE`), `<MemberGrid />` (using `src/api/members.ts`), `<MemberDetailModal />` (`role="dialog"`), and `<States />` (loading skeleton & error+retry) inside `TeamMembersShell.tsx`.
- **M4 (#7 — Follow-up)**:
  - Final responsive polish & E2E validation across Desktop (`1280x800` 2/4-col) and Mobile (`375x812` 1-col, zero `overflow-x`).
