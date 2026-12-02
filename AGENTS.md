# Engineering & Design System Standards (AGENTS.md)

## 1. Icon & Emoji Architecture (Single Source of Truth)
- **Barrel Entry Point:** Always import icon components and helpers from `src/shr/icons` (never deep-import internal files unless extending the icon system itself).
- **Main Icon Component:** Use `<AppIcon name="..." />` for all domain icons.
- **Zero Raw Unicode Emojis:** Raw Unicode emojis (e.g. ⚠️, 💰, 📝, 🐔) are strictly forbidden in `src/` UI strings, labels, and logs. Always use `AppIcon` or pure text.
- **Pure Vector Assets:** Every `.svg` in `public/assets/emojis/` must contain pure vector geometry (`<path>`, `<rect>`, `<circle>`) with a valid `viewBox`. Never embed `<text>` tags with Unicode emojis inside SVG files, and never create duplicate-hash SVG files (use `ICON_KEY_ALIASES` in `src/shr/icons/AppIcons.tsx`).

## 2. Controlled Vocabulary & Semantic Inheritance
- **Central Taxonomy:** Before assigning an icon to a Persian label or adding new UI sections, check `src/shr/icons/taxonomy.ts` (`DOMAIN_TAXONOMY` and `resolveTermIcon()`).
- **Semantic Inheritance:** Grammatical variants (singular/plural like «جوجه» / «جوجه‌ها», half-spaces, or descriptive adjectives like «جوجه سه‌روزه») inherit the parent concept's icon.
- **Sibling Uniqueness:** Two distinct options displayed side-by-side in the same array, menu, or page must never share the same icon.
- **Label Consistency:** Identical Persian labels across modules must map to the same icon unless explicitly registered in `POLYSEMOUS_TERMS`.

## 3. Codemod & Verification Rules
- **Inspect Before Mutate:** Never guess export names or prop signatures via regex; inspect via TypeScript AST or `src/shr/icons/index.tsx`.
- **Mandatory Verification:** Every change must pass `npm run typecheck` and `npm run verify:guards`.

## Executable Architectural Governance (Fitness Functions — Mandatory for All AI Agents)

1. **No Guessing / Full-Repo Discovery First:** Never audit a module or domain by sampling a few files. Always run `npm run verify:guards` and `npm run audit:mod -- <module>` first so AST & Fitness Functions expose 100% of violations.
2. **Zero Raw Unicode Emojis (`[U1]`):** Raw Unicode pictographic emojis (e.g., `🐔`, `⚠️`, `✅`, `🔒`, `♻️`) are strictly forbidden anywhere in `src/` (JSX, string literals, help texts, and comments). Always use `<OptionIcon icon="..." />` or plain Persian text.
3. **Zero Orphan SVG Assets (`[U2]`):** Every `.svg` file in `public/assets/emojis/` must be actively referenced in application code (`src/mod/`, `src/cor/`, `src/shr/` outside `src/shr/icons/`). Creating or leaving unused SVG icons is a CI failure.
4. **Strict Icon Governance & Anti-Lazy Rule (`[U3]`):** Inline `<svg>` tags in `src/mod/` are forbidden (use `OptionIcon`). Never default to generic keys like `other` when a domain-specific SVG key exists in `iconManifest.ts`.
5. **Zero Dead / Orphan Files (`[U4]`):** Whenever refactoring or replacing a feature, scan for unreferenced files/exports and delete dead code immediately. Unreachable files outside entry roots are a CI failure.
6. **Mandatory Transactional Ship Protocol (Checkpoint -> Verify -> Commit & Push / Rollback):**
   - Before any multi-file edit, run `bash scripts/ship.sh checkpoint` to snapshot the last known good tree.
   - After editing, run `bash scripts/ship.sh "<commit message>"` (which gates on `verify:guards` + `tsc --noEmit` + `npm run build`, then runs `git commit` & `git push`).
   - If verification fails and cannot be cleanly fixed in one pass, rollback to the checkpoint (`ROLLBACK_ON_FAIL=1`) so broken state is never left behind or pushed.

## Living Rule Evolution & Anti-Gaming Policy (Continuous Governance)

1. **One-Way Ratchet (No Weakening Rules):** AI agents may tighten thresholds (lower ceilings) or add new Fitness Functions, but must **never** weaken, delete, or loosen existing guard tests, `AGENTS.md` rules, or add `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / new `as any` bypasses (`[U5]`) to force a green build.
2. **Post-Feature Health Audit (Keeping Rules Fresh as the App Grows):** After completing any major feature, refactor, or schema change, run a repo-wide health check (`npm run verify:guards`) and evaluate whether the new feature introduced a recurring anti-pattern, missing migration, or bundle/UI blind spot.
3. **3-Stage Rule Lifecycle (Audit -> Remediate -> Lock):** When a new architectural nuance is discovered:
   - First scan the whole repo to measure all occurrences;
   - Second clean up existing violations across modules;
   - Third lock the rule as an automated Fitness Function in `src/test/` so future agents enforce it automatically without user reminders.

## Global Benchmark & Zero-Guesswork Root-Cause Protocol

1. **Deduplication First ([LAW-DEDUP]):** Before adding any new rule, helper, or guard, audit existing laws in `src/test/` so rules remain single-source and non-redundant.
2. **Global Standard Comparison (Strengths vs. Weaknesses):** Before designing or refactoring any module/feature, benchmark the proposed approach against global industry standards and explicitly compare it with the current codebase to identify **Strengths** (preserve) and **Weaknesses** (remediate).
3. **Zero-Guesswork & Root-Cause Resolution:** Never patch symptoms blindly or guess file structures/APIs. Inspect the real source files first, trace the exact root cause, use TypeScript AST (`ts.createSourceFile`) for structural codemods, and ship a complete, comprehensive fix via `bash scripts/ship.sh "<commit message>"`.

## Two-Stage Exhaustive AST Extraction Protocol ([LAW-EXTRACTION-PROTOCOL])

- **Stage 1 — Exhaustive AST Extraction & Audit (No Early Filtering, No Sampling):** Before analyzing or modifying UI flows, modals, selectors, or option lists, extract all matching AST nodes and collections across real source files without dropping items early or guessing.
- **Stage 2 — Logic Audit & Root-Cause Fix:** Inspect how extracted components and options actually work, identify strengths to preserve and weaknesses/bugs to fix, and apply a complete root-cause fix verified via `bash scripts/ship.sh "<commit message>"`.
