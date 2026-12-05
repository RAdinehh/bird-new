# Icon & Selector System Roadmap (Living Architecture Tracker)

## Status
- Phase 0 (Baseline & Inventory): Completed (Read-only audit)
- Phase 1 (Full AST Codebase Audit): Completed (51 selectNoTitle, 91 rawOptions, 17 smartSelectNoIcon)
- Phase 2 (ADR & Semantic Matrix): In Progress (Awaiting user approval on semantic matrix)
- Phase 3 (Core Foundation): Pending
- Phase 4 (Incremental Module Rollout): Pending
- Phase 5 (Guardrails & Cleanup): Pending

## Phase 1 Baseline Metrics by Module
- mod/tra: selectNoTitle=17, rawOptions=43, smartSelectNoIcon=0
- mod/set: selectNoTitle=12, rawOptions=22, smartSelectNoIcon=0
- mod/flk: selectNoTitle=7, rawOptions=13, smartSelectNoIcon=0
- shr: selectNoTitle=5, rawOptions=5, smartSelectNoIcon=2
- mod/cal: selectNoTitle=2, rawOptions=0, smartSelectNoIcon=0
- mod/doc: selectNoTitle=2, rawOptions=0, smartSelectNoIcon=0
- mod/dlg: selectNoTitle=0, rawOptions=0, smartSelectNoIcon=15
- mod/fed: selectNoTitle=1, rawOptions=3, smartSelectNoIcon=0
- mod/inc: selectNoTitle=1, rawOptions=5, smartSelectNoIcon=0
- mod/dsh: selectNoTitle=1, rawOptions=0, smartSelectNoIcon=0

## Out-of-Scope Structural Debts Logged for Later Tracks
- Raw digit literals in option/range labels (StatsPage, SmartRuleEditor, tra/calc, filter/configs/tra, uom).
- Direct `.emoji` string interpolation inside `<option>` labels in payments UI.
