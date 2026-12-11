import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import {
  BentoGrid,
  BentoStatTile,
  formatEventReasonFa,
  formatEventTypeFa,
} from '../shr/components/bento/BentoPrimitives';

describe('Bento Base Layer Regression Suite', () => {
  it('maps raw English event types and reasons to localized text without English leaks', () => {
    expect(formatEventTypeFa('mortality')).not.toMatch(/mortality/i);
    expect(formatEventTypeFa('death')).not.toMatch(/death/i);
    expect(formatEventReasonFa('culling')).not.toMatch(/culling/i);
    expect(formatEventReasonFa('disease')).not.toMatch(/disease/i);
  });

  it('prevents overflow and preserves RTL/minWidth constraints on dense numbers and units', () => {
    const { container, getByText } = render(
      <BentoGrid cols={2}>
        <BentoStatTile
          tone="danger"
          value="۴۹۰,۰۰۰ ت/ک"
          label="قیمت پایه"
          sub="۱۵/۳ م مصرف انبار"
        />
        <BentoStatTile
          tone="warn"
          value="۱۰ کاهش (۱۰٪)"
          label="تلفات"
          sub="عددی ثبت نشده"
        />
      </BentoGrid>
    );

    const grid = container.querySelector('.bento-grid') as HTMLElement;
    const tiles = container.querySelectorAll('.bento-stat-tile');

    expect(grid?.getAttribute('dir')).toBe('rtl');
    expect(tiles.length).toBe(2);
    tiles.forEach((el) => {
      expect((el as HTMLElement).style.minWidth).toBe('0px');
      expect((el as HTMLElement).style.overflowWrap).toBe('anywhere');
    });
    expect(getByText('۴۹۰,۰۰۰ ت/ک')).toBeTruthy();
    expect(getByText('۱۰ کاهش (۱۰٪)')).toBeTruthy();
  });
});
