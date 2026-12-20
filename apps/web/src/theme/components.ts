import type { Components, Theme } from '@mui/material/styles';
import { createElement } from 'react';
import { CheckMark } from '../components/CheckMark';
import type { Scheme } from './index';

/** Component overrides: soft shapes, soft shadows, no all-caps. */
export function components(s: Scheme): Components<Theme> {
  return {
    MuiCssBaseline: {
      styleOverrides: {
        body: { WebkitFontSmoothing: 'antialiased' },
        // iOS zooms in on any field under 16px when it's focused, and the
        // installed app then stays zoomed. On iOS only, fields are at least
        // 16px; bigger ones (task titles) keep their size. 1em is the size
        // the field inherits from its MUI wrapper.
        '@supports (-webkit-touch-callout: none)': {
          'input, textarea, select, [contenteditable="true"]': {
            fontSize: 'max(16px, 1em) !important',
          },
        },
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': {
            transitionDuration: '0.01ms !important',
            animationDuration: '0.01ms !important',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: { rounded: { borderRadius: 20 } },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          borderRadius: 20,
          boxShadow: '0 8px 32px rgba(31, 42, 31, 0.06)',
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 12, padding: '10px 20px' },
      },
      // Sage fails contrast as text, so text and outlined buttons use its text shade.
      variants: [
        {
          props: { variant: 'text', color: 'primary' },
          style: { color: s.primaryText },
        },
        {
          props: { variant: 'outlined', color: 'primary' },
          style: { color: s.primaryText },
        },
      ],
    },
    MuiFab: {
      styleOverrides: {
        root: { boxShadow: '0 8px 24px rgba(31, 42, 31, 0.18)' },
      },
    },
    // Sage fails contrast as text, so the selected label uses ink.
    MuiBottomNavigationAction: {
      styleOverrides: {
        root: { color: s.inkSecondary, '&.Mui-selected': { color: s.ink } },
      },
    },
    // Every checkbox draws the same mark as task checks, in the person's chosen shape.
    MuiCheckbox: {
      defaultProps: {
        icon: createElement(CheckMark, { state: 'off' }),
        checkedIcon: createElement(CheckMark, { state: 'on' }),
        indeterminateIcon: createElement(CheckMark, { state: 'some' }),
      },
    },
    MuiChip: {
      styleOverrides: { root: { borderRadius: 12 } },
    },
  };
}
