import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { CardActions, type CardAction } from '../shr/components/ui/CardActions';

describe('Exploratory test: CardActions behavior across bento and standard UI modes', () => {
  beforeEach(() => {
    document.documentElement.setAttribute('data-ui', 'bento');
  });

  afterEach(() => {
    document.documentElement.removeAttribute('data-ui');
  });

  it('respects hidden actions and triggers visible action handlers in bento mode', () => {
    const onEdit = vi.fn();
    const onHidden = vi.fn();
    const actions: CardAction[] = [
      { id: 'edit', label: 'ویرایش', onClick: onEdit, variant: 'primary', priority: 10 },
      { id: 'hidden-act', label: 'مخفی', onClick: onHidden, hidden: true },
      { id: 'history', label: 'تاریخچه', onClick: () => {}, priority: 40 },
    ];

    act(() => {
      render(React.createElement(CardActions, { actions }));
    });
    expect(screen.queryByText('مخفی')).toBeNull();
    const editBtn = screen.getByText('ویرایش');
    act(() => {
      fireEvent.click(editBtn);
    });
    expect(onEdit).toHaveBeenCalledTimes(1);
  });
});
