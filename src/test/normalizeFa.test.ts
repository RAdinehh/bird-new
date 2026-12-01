import { describe, it, expect } from 'vitest';
import { normalizePersianText } from '../shr/domain/normalizeFa';

describe('normalizePersianText', () => {
  it('مقادیر خالی، null و undefined را به رشته خالی برمی‌گرداند', () => {
    expect(normalizePersianText('')).toBe('');
    expect(normalizePersianText(null)).toBe('');
    expect(normalizePersianText(undefined)).toBe('');
  });

  it('حروف عربی ي و ک و همزه‌های آ/أ/إ را به شکل یکسان نرمال می‌کند', () => {
    expect(normalizePersianText('آب و اب')).toBe('اب و اب');
    expect(normalizePersianText('يک كارت أ ب إ')).toBe('یک کارت ا ب ا');
  });

  it('ارقام عربی و انگلیسی را به ارقام فارسی تبدیل می‌کند', () => {
    expect(normalizePersianText('١٢٣ + 456')).toBe('۱۲۳ + ۴۵۶');
  });

  it('اصطلاحات دامداری و افعال پیشوندی را با نیم‌فاصله یکدست می‌کند', () => {
    expect(normalizePersianText('مرغ تخم گذار و تخم نطفه دار')).toBe(
      'مرغ تخم\u200cگذار و تخم\u200cنطفه‌دار'
    );
    expect(normalizePersianText('جوجه یک روزه در پیش فروش')).toBe(
      'جوجه یک\u200cروزه در پیش\u200cفروش'
    );
    expect(normalizePersianText('به زودی انجام می شود و نمی شود')).toBe(
      'به زودی انجام می‌شود و نمی‌شود'
    );
  });

  it('فاصله‌های اضافه، تب، خط جدید و نیم‌فاصله‌های زاید را تمیز می‌کند', () => {
    expect(normalizePersianText('   تست   با   فاصله   زیاد\n\t  ')).toBe(
      'تست با فاصله زیاد'
    );
    expect(normalizePersianText('\u200cسلام\u200c   \u200cدنیا\u200c')).toBe(
      'سلام دنیا'
    );
  });
});
