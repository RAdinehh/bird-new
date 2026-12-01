/**
 * موتور استانداردسازی متون فارسی:
 * - تبدیل حروف و ارقام عربی به فارسی استاندارد
 * - یکسان‌سازی نیم‌فاصله‌ها
 */
export function normalizePersianText(input: string): string {
  if (!input) return '';
  return input
    .replace(/\u064A/g, 'ی')
    .replace(/\u0643/g, 'ک')
    .replace(/[\u0660-\u0669]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0x0660 + 0x06F0))
    .replace(/تخم\s*گذار/g, 'تخم‌گذار')
    .replace(/تخم‌نطفه‌دار/g, 'تخم نطفه‌دار')
    .replace(/تخم‌خوراکی/g, 'تخم خوراکی')
    .replace(/نطفه\s+دار/g, 'نطفه‌دار')
    .replace(/یک\s+روزه/g, 'یک‌روزه')
    .replace(/پیش\s+فروش/g, 'پیش‌فروش')
    .replace(/می\s+شود/g, 'می‌شود')
    .replace(/می\s+شوند/g, 'می‌شوند')
    .trim();
}
