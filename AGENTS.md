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
## خودکشفی خطاها و باگ‌ها (Bug Discovery Playbook)
پیش از اعلام اتمام کار یا سپردن کار به مرحله بعد، هوش مصنوعی باید خودش این موارد را فعالانه بررسی و راستی‌آزمایی کند:
1. **ورودی، فرمت و نمایش:** بررسی کند که فیلدهایی مثل شماره تلفن جداکننده ناخواسته اضافه نکنند و منطق فرمت/اعتبارسنجی با رفتار واقعی هم‌خوان باشد.
2. **نام فارسی، برچسب و آیکون‌ها:** بررسی کند که گزینه‌ها و موجودیت‌ها (مثل بانک‌ها و نام فارسی کوتاه/واضح آن‌ها) برچسب درست و آیکونِ هم‌خوان داشته باشند.
3. **تکمیل واقعی در فایل‌های اصلی و عدم ایجاد خطای جدید:** مطمئن شود تغییرات واقعاً روی فایل‌های مقصد نوشته شده‌اند، سقف‌های گارد (مانند عملگر غیرقطعی در تایپ‌اسکریپت) نقض نشده‌اند و همه تست‌ها پس از آخرین ویرایش اجرا و پاس شده‌اند.
4. **انضباط شل و ثبت وضعیت:** در `state_guard.py` هر فایل را با پرچم مستقل `--files` ثبت کند، رکوردهای فایل‌های تغییریافته را هم‌گام نگه‌دارد و در دستورهای `bash` داخل نقل‌قول دوتایی از `!` استفاده نکند.
## قانون اجباریِ بازرسی واقعیِ کامپوننت قبل از هر تغییر (Inspect Before Edit)
پیش از نوشتن هر اسکریپت یا تغییر روی فایل‌ها:
1. **کد واقعی را بخوان و چاپ کن:** ابتدا خطوط واقعیِ فرم، کامپوننتِ فرزند و توابعِ فرمت‌دهیِ مرتبط (مثل `PhoneField`، فیلدهای تلفن، کد ملی، کد پستی و `BANKS`) را ببین تا بدانی دقیقاً چه کامپوننت یا پراپی جداکننده یا متن حروفی تولید می‌کند.
2. **حدس نزن؛ ریشه را دنبال کن:** اگر در تصویر یا اجرا جداکننده یا فرمتِ ناخواسته دیده شد، به جای تغییر سطحیِ یک خط، کل زنجیرهِ `value`، `onChange` و کامپوننتِ رندرکننده را بررسی کن.
3. **تستِ منطقی و رفتاری بنویس:** تست‌ها نباید فقط به وجود یک رشته بسنده کنند؛ باید منطق و الگوی واقعیِ فیلدها و توابع را بررسی کنند تا در صورت وجود باگِ منطقی یا فرمتی، با خطای واضح و اقدام اصلاحی شکست بخورند.

## قانون الزامی: بررسی کامپوننت‌ها و ابزارهای مشترک پیش از هر تغییر (Shared-First)
قبل از ساخت هر کامپوننت UI، کارت آمار/KPI، فرم، فیلتر، یا منطق هوشمندی در `src/mod/`:
1. ابتدا فهرست `src/shr/components/ui/` (از جمله `KpiCard`, `StatBox`, `SummaryCard`, `MiniStat`, `Modal`, `Sheet`, `Tabs`, `ActionMenu`, `AlertBox`, `QuantityUnitInput`) و `src/shr/components/` را بررسی کن و **فقط از کامپوننت مشترک ایمپورت کن**.
2. برای هوشمندی قیمت/ناهنجاری و پروفایل‌های تورمی، ابتدا `src/shr/intelligence/` را بررسی کن و منطق موازی نساز.
3. برای برچسب‌ها و واحدهای فارسی، ابتدا `src/shr/domain/dictionary` را بررسی کن و از `t('...')` استفاده کن.
4. این قانون با گارد `[RCA-SHARED-UI-SHADOW]` در `npm run verify:guards` به‌صورت خودکار کنترل می‌شود.
