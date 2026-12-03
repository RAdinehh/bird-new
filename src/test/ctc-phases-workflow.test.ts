import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';

const readMod = (rel: string) =>
  fs.readFileSync(path.resolve(process.cwd(), 'src/mod/ctc', rel), 'utf8');

function assertToken(
  code: string,
  fileRel: string,
  content: string,
  token: string,
  fixHint: string,
) {
  expect(
    content.includes(token),
    [
      `[${code}] خطا در src/mod/ctc/${fileRel}: نشانه «${token}» یافت نشد.`,
      `علت: قابلیت یا قرارداد این مرحله در فایل اعمال نشده یا تغییر داده شده است.`,
      `اقدام اصلاحی: ${fixHint}`,
    ].join('\n'),
  ).toBe(true);
}

describe('CTC Module Phased Workflow & Capability Contracts', () => {
  it('[CTC-PHASE-1] enforces safe store migration on contacts with legacy people/customerType compatibility', () => {
    const storeSrc = readMod('store.ts');
    assertToken('CTC-PHASE-1', 'store.ts', storeSrc, 'migrate:', 'مهاجرت نسخه استیت در useCtc را حفظ کنید.');
    assertToken('CTC-PHASE-1', 'store.ts', storeSrc, 'contacts', 'کلید اصلی contacts در مهاجرت استیت باید حفظ شود.');
    assertToken('CTC-PHASE-1', 'store.ts', storeSrc, 'customerTypes', 'مهاجرت آرایه customerTypes از داده‌های قدیمی را حفظ کنید.');
  });

  it('[CTC-PHASE-2] enforces card, shaba, and account validation during contact save', () => {
    const pageSrc = readMod('ContactsPage.tsx');
    assertToken('CTC-PHASE-2', 'ContactsPage.tsx', pageSrc, 'cardValidation', 'در save() اعتبارسنجی شماره کارت را با cardValidation چک کنید.');
    assertToken('CTC-PHASE-2', 'ContactsPage.tsx', pageSrc, 'shabaValidation', 'در save() اعتبارسنجی شماره شبا را با shabaValidation چک کنید.');
    assertToken('CTC-PHASE-2', 'ContactsPage.tsx', pageSrc, 'accountValidation', 'در save() اعتبارسنجی شماره حساب را با accountValidation چک کنید.');
  });

  it('[CTC-PHASE-3] enforces profile fields and role-specific controls using shared SmartSelect', () => {
    const modalSrc = readMod('components/ContactFormModal.tsx');
    const checks: Array<[string, string]> = [
      ['phone2', 'فیلد تلفن دوم (phone2) را در ContactFormModal نگه دارید.'],
      ['email', 'فیلد ایمیل (email) را در ContactFormModal نگه دارید.'],
      ['city', 'فیلد شهر (city) را در ContactFormModal نگه دارید.'],
      ['SUPPLIER_TYPES', 'بخش انواع تأمین‌کننده را با SUPPLIER_TYPES در فرم نگه دارید.'],
      ['SALARY_TYPES', 'گزینه‌های نوع حقوق را از SALARY_TYPES بخوانید.'],
      ['SmartSelect', 'برای انتخاب نوع حقوق از کامپوننت مشترک SmartSelect استفاده کنید.'],
    ];
    for (const [token, hint] of checks) {
      assertToken('CTC-PHASE-3', 'components/ContactFormModal.tsx', modalSrc, token, hint);
    }
  });

  it('[CTC-PHASE-4] enforces quick role filtering and toast-backed quick copy in tab panel', () => {
    const panelSrc = readMod('components/ContactTabPanel.tsx');
    assertToken('CTC-PHASE-4', 'components/ContactTabPanel.tsx', panelSrc, 'quickRole', 'فیلتر سریع نقش (quickRole) را در ContactTabPanel نگه دارید.');
    assertToken('CTC-PHASE-4', 'components/ContactTabPanel.tsx', panelSrc, 'همه نقش‌ها', 'گزینه «همه نقش‌ها» را برای فیلتر سریع نقش حفظ کنید.');
    assertToken('CTC-PHASE-4', 'components/ContactTabPanel.tsx', panelSrc, 'copyWithToast', 'کپی سریع را با کمک‌تابع مشترک copyWithToast انجام دهید.');
    assertToken('CTC-PHASE-4', 'components/ContactTabPanel.tsx', panelSrc, 'toastMsg', 'بازخورد کپی باید با toastMsg انجام شود.');
  });

  it('[CTC-TRAP-GUARD] prevents non-null assertion (!.) regressions in edited CTC modules', () => {
    const targets = [
      'store.ts',
      'ContactsPage.tsx',
      'components/ContactFormModal.tsx',
      'components/ContactTabPanel.tsx',
      'format.ts',
    ];
    for (const rel of targets) {
      const content = readMod(rel);
      const lines = content.split(/\r?\n/);
      lines.forEach((line, idx) => {
        if (/!\./.test(line)) {
          throw new Error(
            `[CTC-TRAP-GUARD] خطا در src/mod/ctc/${rel}:${idx + 1}: عملگر غیرقطعی '!.' در خط «${line.trim()}» پیدا شد.\n` +
              `علت: استفاده از '!.' باعث افزایش شمارنده گارد TYPE-SAFETY و خطای احتمالی در زمان اجرا می‌شود.\n` +
              `اقدام اصلاحی: مقدار را در یک متغیر محلی بررسی کنید و به‌جای '!.' از شرط صریح استفاده کنید.`
          );
        }
      });
    }
  });

  it('[CTC-NO-PHONE-NATIONALID-SEPARATOR] prevents thousands separator formatting on phone and nationalId in ContactFormModal', () => {
    const modalSrc = readMod('components/ContactFormModal.tsx');
    const badPatterns: Array<[RegExp, string]> = [
      [/nationalId[^\n;]*toLocaleString|nationalId[^\n;]*formatMoney|nationalId[^\n;]*numberToWords/i, 'کد ملی نباید با فرمت عدد/مبلغ یا حروفی نمایش داده شود.'],
      [/phone[^\n;]*toLocaleString|phone[^\n;]*formatMoney|phone[^\n;]*numberToWords/i, 'شماره تلفن نباید با فرمت عدد/مبلغ یا حروفی نمایش داده شود.'],
    ];
    for (const [rx, hint] of badPatterns) {
      if (rx.test(modalSrc)) {
        throw new Error(
          `[CTC-NO-PHONE-NATIONALID-SEPARATOR] خطا در src/mod/ctc/components/ContactFormModal.tsx:\n` +
            `علت: الگوی فرمت عددی/مبلغی یا حروفی روی تلفن یا کد ملی شناسایی شد.\n` +
            `اقدام اصلاحی: ${hint}`
        );
      }
    }
  });

  it('[CTC-STRICT-PLAIN-PHONE-NATIONALID] ensures nationalId and phone in ContactFormModal do not use currency/word-readout formatting', () => {
    const modalSrc = readMod('components/ContactFormModal.tsx');
    const natIdx = modalSrc.indexOf('کد ملی');
    if (natIdx !== -1) {
      const slice = modalSrc.slice(Math.max(0, natIdx - 120), natIdx + 450);
      if (/MoneyInput|AmountInput|NumberInput|toPersianWords|numberToWords|showWords|words/i.test(slice)) {
        throw new Error(
          `[CTC-STRICT-PLAIN-PHONE-NATIONALID] خطا در فیلد کد ملیِ ContactFormModal.tsx:\n` +
            `علت: فیلد کد ملی به کامپوننت یا قابلیت عددی/مبلغی/حروفی متصل است.\n` +
            `اقدام اصلاحی: برای کد ملی از ورودی ساده عددی بدون جداکننده و بدون متن حروفی استفاده کنید.`
        );
      }
    }
  });

  it('[CTC-SMART-LOGIC-GUARD] checks logical field rules for phone, nationalId, postalCode and bank labels', () => {
    const modalSrc = readMod('components/ContactFormModal.tsx');
    const fmtSrc = readMod('format.ts');
    const storeSrc = readMod('store.ts');

    // Logical check 1: Phone and nationalId in modal must not route through currency/word-readout formatters
    const fieldSections = modalSrc.split(/<Field\b/g).slice(1);
    for (const sec of fieldSections) {
      const isPhoneOrNatOrZip = /تلفن|کد ملی|کد پستی|phone|nationalId|postalCode/i.test(sec.slice(0, 140));
      if (isPhoneOrNatOrZip) {
        const hasMoneyOrWords = /(toLocaleString|formatMoney|formatPrice|numberToWords|toPersianWords|showWords|words)/i.test(sec);
        if (hasMoneyOrWords) {
          throw new Error(
            `[CTC-SMART-LOGIC-GUARD] خطای منطقی در فیلد تماس/کد ملی/کد پستیِ ContactFormModal.tsx:\n` +
              `علت: فیلد شناسه/تلفن/کد پستی به منطق فرمت پولی/جداکننده سه‌رقمی یا تبدیل حروفی متصل شده است.\n` +
              `اقدام اصلاحی: این فیلدها را به عنوان شناسه/شماره بدون جداکننده سه‌رقمی و بدون متن حروفی نگه دارید.`
          );
        }
      }
    }

    // Logical check 2: formatPhone should strip non-digits/separators and return Persian digits without adding separators
    const fpMatch = fmtSrc.match(/export function formatPhone[\s\S]*?\n\}/);
    if (fpMatch) {
      const fpBody = fpMatch[0];
      const addsSeparator = /(join\(['"]\s*[-٬,]\s*['"]\)|['"]\s*[٬,]\s*['"]\s*\+|toLocaleString)/.test(fpBody);
      const usesPersian = /toFa\(/.test(fpBody);
      if (addsSeparator || !usesPersian) {
        throw new Error(
          `[CTC-SMART-LOGIC-GUARD] خطای منطقی در formatPhone (src/mod/ctc/format.ts):\n` +
            `علت: formatPhone یا جداکننده اضافه می‌کند یا خروجی را به ارقام فارسی (toFa) تبدیل نمی‌کند.\n` +
            `اقدام اصلاحی: شماره را بدون جداکننده و با toFa برگردانید.`
        );
      }
    }

    // Logical check 3: refah bank should have concise Persian label available
    if (!/بانک رفاه/.test(storeSrc) && !/بانک رفاه/.test(fmtSrc)) {
      throw new Error(
        `[CTC-SMART-LOGIC-GUARD] خطای منطقی در برچسب بانک رفاه:\n` +
          `علت: نام فارسی کوتاه «بانک رفاه» یافت نشد.\n` +
          `اقدام اصلاحی: برچسب فارسی واضح و کوتاه برای بانک‌ها در store.ts یا format.ts تعریف کنید.`
      );
    }
  });
});
