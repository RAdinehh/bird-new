import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

describe('Engineering and Development Guide guard', () => {
  const guidePath = path.resolve(process.cwd(), 'docs/ENGINEERING-AND-DEVELOPMENT-GUIDE.md');

  it('exists and is non-empty', () => {
    expect(fs.existsSync(guidePath)).toBe(true);
    const content = fs.readFileSync(guidePath, 'utf8');
    expect(content.trim().length).toBeGreaterThan(500);
  });

  it('covers core engineering, architecture, debugging, UI/UX, and verification sections', () => {
    const content = fs.readFileSync(guidePath, 'utf8');
    const requiredMarkers = [
      'کشف وضعیت موجود',
      'معماری، مرزها و مالکیت داده',
      'اصول مهندسی و استاندارد کدنویسی',
      'مدل داده، یکپارچگی، تراکنش‌ها و تداوم آفلاین',
      'باگ‌یابی و دیباگینگ ریشه‌ای',
      'تجربه کاربری، رابط کاربری و راست‌به‌چپ',
      'راستی‌آزمایی',
    ];
    for (const marker of requiredMarkers) {
      expect(content).toContain(marker);
    }
  });
});
