# AGENTS.md — Bird-new Engineering & Guard Rules

## 1. Environment & Workflow
- Environment: Termux on Android (`~/Bird-new`).
- Keep terminal/bundle outputs at or below 1900 lines (`MAX_LINES = 1900`).
- Inspect real files and existing tests/guards before editing; never guess paths, exports, or baselines.
- Before multi-file edits, run `bash scripts/ship.sh checkpoint`.
- Final verification and release run strictly through `bash scripts/ship.sh "<commit message>"` (`verify:guards` -> `tsc --noEmit` -> `npm run build` -> `git commit` & `git push`; supports `ROLLBACK_ON_FAIL=1`).

## 2. Architecture & Ratchet Rules
- Layer direction is strictly `cor <- shr <- mod`. Do not increase circular imports (`RCA-CYCLES`, ceiling 10), cross-module imports (`364`), or `cor -> shr/mod` (`28`) / `shr -> mod` (`74`) leaks.
- Do not increase cross-module deep imports into another module's `components/` or `hooks/` (`LAW-L9`, ceiling 1).
- Keep these 10 components in `src/shr/components/` (`LAW-L10`): `SelectSheetShell`, `SmartSelect`, `EditableSelect`, `AutocompleteSheet`, `DependentSelect`, `Field`, `Input`, `EntityLink`, `OverrideHint`, `ExpandableCard`.
- Use `SmartSelect` instead of adding raw `<Select>` / `<select>` / aliased `Select` in `src/mod/` (`RCA-SHARED-UI`, ceiling 22).
- Never exceed ratchet ceilings for `.getState()` in `.tsx` outside `api/` and handlers (`LAW-L1`, 42), raw Zod `.parse()`/`.safeParse()` in `src/mod/` outside `rules/` (`LAW-L3`, 5), files over 500 lines (`LAW-L7`, 38 total / 32 in `src/mod/`), `as any` (`531` in `U5` / `535` in ratchet), `: any` (`840`), `as unknown as` (`23`), `!.` (`26`), `catch {}` (`39` / `82`), `.catch(() => {})` (`7`), `key={index}` (`62`), `console.*` (`154` in `src/mod/`, `52` outside), or `eslint-disable` (`19`).
- Keep `@ts-ignore` / `@ts-expect-error` / `@ts-nocheck` (`0`), `TODO`/`FIXME`/`HACK`/`XXX` (`0`), `debugger` (`0`), and `.skip` growth (`5`) under control.
- Never delete dead code blindly without checking references (`U4` forbids unreferenced source files), and never remove warehouse movement history in `src/mod/whs/store.ts` (`LAW-DEL`).

## 3. UI, Icons & Dictionary Rules
- Zero raw Unicode emojis anywhere in `src/` (`U1` / `UNICODE-0`). Use `<OptionIcon icon="..." />` in `src/mod/` and never add `<svg width="30">` or raise `icon="other"` above `14` (`U3`).
- Every `.svg` in `public/assets/emojis/` must be pure vector geometry with `viewBox`, zero duplicate hashes (`ASSET-1`, `ASSET-2`), and active usage in app code (`U2`).
- Do not hardcode Persian strings that already exist in `DICTIONARY`; use `t(...)` / `dt(...)` and keep dictionary keys and `ICON_KEYS` unique and valid (`domain-dictionary-guard.test.ts`).
- Never weaken guard tests or duplicate rule IDs (`LAW-SEAL`, `LAW-DEDUP`).
