import { ButtonBase } from '@mui/material';
import { PlusIcon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { sage } from '../theme/tokens';

/**
 * A quiet way to add something at the end of a page, with the same look
 * as the "Add a task" fields (a lighter fill, to show on the page itself),
 * for things that open their own editor.
 */
export function QuietAddButton({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <ButtonBase
      onClick={onClick}
      sx={{
        width: '100%',
        justifyContent: 'flex-start',
        gap: 1,
        px: 1.5,
        minHeight: 44,
        borderRadius: 2,
        bgcolor: 'rgba(255, 255, 255, 0.4)',
        color: 'text.secondary',
        typography: 'body1',
        textAlign: 'left',
        transition: 'background-color 200ms',
        '@media (hover: hover)': {
          '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.7)' },
        },
        '&.Mui-focusVisible': (t) => ({
          boxShadow: `0 0 0 2px ${t.palette.primary.main}`,
        }),
      }}
    >
      <PlusIcon size={18} color={sage.primaryText} aria-hidden />
      {children}
    </ButtonBase>
  );
}
