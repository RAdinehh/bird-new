import fs from 'node:fs';
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BottomNav from '../shr/components/BottomNav';

describe('BottomNav', () => {
  it('رندر بدون خطا', () => {
    const { container } = render(<MemoryRouter><BottomNav /></MemoryRouter>);
    expect(container).toBeTruthy();
  });

  it('keeps steady-state active icon motion unblocked by inline animation:none and preserves gentle bounds', () => {
    const src = fs.readFileSync('src/shr/components/BottomNav.tsx', 'utf8');
    // Root cause previously: setting inline `animation: isPressed ? ... : 'none'` on <svg>
    // overrode the steady-state CSS animation on a[aria-current="page"] svg once press ended.
    expect(src).not.toContain("animation: isPressed ? 'pmNavPressSubtle 140ms ease-out' : 'none'");
    expect(src).toContain('data-nav-icon-backdrop="true"');
    expect(src).toContain('@keyframes pmActiveIconIdle');
    expect(src).toMatch(/pmActiveIconIdle\s+3\.6s/);
  });
});
