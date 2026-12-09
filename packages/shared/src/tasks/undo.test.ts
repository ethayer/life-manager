import { describe, expect, it } from 'vitest';
import { isQuickUndo, QUICK_UNDO_MINUTES, undoTaskPatch } from './undo.js';

const at = (iso: string) => ({ completedAt: iso });

describe('quick undo', () => {
  const now = new Date('2026-12-09T10:00:00.000Z');

  it('counts an uncheck within the window as a slip', () => {
    expect(isQuickUndo(at('2026-12-09T10:00:00.000Z'), now)).toBe(true);
    expect(isQuickUndo(at('2026-12-09T09:56:00.000Z'), now)).toBe(true);
    const edge = new Date(now.getTime() - QUICK_UNDO_MINUTES * 60_000);
    expect(isQuickUndo(at(edge.toISOString()), now)).toBe(true);
  });

  it('keeps later unchecks as a change of plan', () => {
    expect(isQuickUndo(at('2026-12-09T09:54:59.000Z'), now)).toBe(false);
    expect(isQuickUndo(at('2026-12-08T10:00:00.000Z'), now)).toBe(false);
  });

  it('does not trust a check-off from the future (clock skew)', () => {
    expect(isQuickUndo(at('2026-12-09T10:01:00.000Z'), now)).toBe(false);
  });
});

describe('undoTaskPatch', () => {
  it('restores exactly what the task had before', () => {
    expect(
      undoTaskPatch(
        { dueDateWas: '2026-12-09' },
        {
          status: 'onHold',
          holdUntil: '2026-12-10T16:00:00.000Z',
          dueDate: '2026-12-09',
          completedAt: null,
          doneStepIds: ['a'],
        },
      ),
    ).toEqual({
      status: 'onHold',
      holdUntil: '2026-12-10T16:00:00.000Z',
      dueDate: '2026-12-09',
      completedAt: null,
    });
  });

  it('falls back to the date the check-off cleared', () => {
    expect(undoTaskPatch({ dueDateWas: '2026-12-01' })).toEqual({
      status: 'open',
      completedAt: null,
      dueDate: '2026-12-01',
    });
  });
});
