const ZWNJ = '\u200c';

/**
 * موتور استانداردسازی متون فارسی برای جستجو و تطبیق:
 * - یکسان‌سازی حروف، همزه‌ها (آ/أ/إ -> ا) و ارقام
 * - یکسان‌سازی نیم‌فاصله‌ها و فاصله‌های اضافه
 */
export function normalizePersianText(input?: string | null): string {
  if (!input) return '';

  let text = input
    .replace(/\u064A/g, 'ی')
    .replace(/\u0643/g, 'ک')
    .replace(/[آأإ]/g, 'ا')
    .replace(/[\u0660-\u0669]/g, (d) =>
      String.fromCharCode(d.charCodeAt(0) - 0x0660 + 0x06f0)
    )
    .replace(/[0-9]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 48 + 0x06f0));

  const domainPairs: ReadonlyArray<readonly [RegExp, string]> = [
    [/تخم\s*\u200c?\s*گذار/g, `تخم${ZWNJ}گذار`],
    [/تخم\s*\u200c?\s*نطفه\s*\u200c?\s*دار/g, `تخم${ZWNJ}نطفه‌دار`],
    [/تخم\s*\u200c?\s*خوراکی/g, `تخم${ZWNJ}خوراکی`],
    [/نطفه\s*\u200c?\s*دار/g, 'نطفه‌دار'],
    [/یک\s*\u200c?\s*روزه/g, `یک${ZWNJ}روزه`],
    [/پیش\s*\u200c?\s*فروش/g, `پیش${ZWNJ}فروش`],
    [/میلی\s*\u200c?\s*لیتر/g, `میلی${ZWNJ}لیتر`],
  ];

  for (const [pattern, replacement] of domainPairs) {
    text = text.replace(pattern, replacement);
  }

  text = text.replace(/(^|\s)(ن?می)(?:\u200c|\s)+([\u0600-\u06FF])/g, (_, prefix, verbPrefix, nextChar) => {
    return `${prefix}${verbPrefix}${ZWNJ}${nextChar}`;
  });

  text = text
    .replace(new RegExp(`(^|\\s)${ZWNJ}+`, 'g'), '$1')
    .replace(new RegExp(`${ZWNJ}+(?=\\s|$)`, 'g'), '');

    text = text.replace(/گروه[\s\u200c]*بندی/g, `گروه${ZWNJ}بندی`);
  return text.replace(/\s+/g, ' ').trim();
}
