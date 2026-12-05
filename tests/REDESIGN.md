# Stageshow redesign — 2026-12-05

## Design brief and application of the skill

This is the working BuildLife application, not a faux product demonstration. Apply Stageshow's craft and composition guidance to the real React/HeroUI interface: one primary subject (the selected day's tasks), quiet supporting surfaces, a single accent, clear reading edges, meaningful numbers, and compact layouts designed for narrow widths.

Reference: `.agents/skills/stageshow/examples/static-card` for list hierarchy and restrained supporting surfaces; `.agents/skills/stageshow/references/craft.md` for spacing, color, typography and state clarity. The example is a reference, not copied runtime code. No simulated cursor, stage frame, filler bars or looping demo is inserted into the product. The skill's film/gate runner for authored demo loops is not applicable to these application screens.

## Changes

- Graphite desktop sidebar, compact profile/XP status, consistent active navigation.
- Neutral light and dark surfaces with green accents and shared spacing/radii.
- Weekly calendar and selected-day list, with live completion/XP summary and selectable weekly activity.
- Task titles open the existing editor. Completion, dates, archives and XP calculations retain their existing model.
- Milestone cards, profile attributes/skills, settings, menus, modal and bottom-sheet styling use the same visual rules.
- Mobile settings access remains available. Editing controls remain 16px, including touch/landscape rules.
- Preserved reduced-motion handling, localStorage key/migration, and independent milestone step completion.

## Browser verification

Chrome preview, real application controls; browser-local test records only:

- Desktop: task creation twice, task completion, daily summary changing 0 → 100 → 50 percent as the second task is added, corresponding XP and weekly bar update.
- Desktop: profile, settings, theme selection and navigation active state.
- Mobile via same-origin iframe at 390px: task list, bottom-sheet editor, computed input and select-trigger font sizes all 16px, fixed action footer visible.
- Mobile at 320px: tasks, milestone cards/detail, floating add menu, profile. Fixed horizontal overflow caused by body min-width combined with classic scrollbars; final measured body/scroll/viewport widths all 305px in the 320px frame.
- Both light and dark themes inspected; functional data remains visible after navigation/reload.

- Tablet at 768px: profile layout, compact sidebar, no horizontal overflow (753px content with classic scrollbar).
- Task title opens the existing editor with its saved values.
- Automated validation: 48 Vitest tests, TypeScript strict and production Vite build.

## Limits

Not tested on physical iOS hardware or with the native iOS keyboard. Iframe viewport checks do not prove Safari gesture, browser-chrome or safe-area behavior. This is manual browser QA plus the existing domain tests, not a full automated end-to-end suite. No animated-demo film-gate claim is made.
