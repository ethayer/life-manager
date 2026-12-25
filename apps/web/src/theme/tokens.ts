/** Palette from plans/stitch/DESIGN.md. Strong colors never carry text. */
export const sage = {
  background: '#E7EFE2',
  surface: '#FFFFFF',
  primary: '#7A9677',
  /** Soft sage behind category icons. */
  primaryTint: '#C1D0BD',
  primaryText: '#5C715A',
  ink: '#1F2A1F',
  inkSecondary: '#5B665B',
  cream: '#D7B781',
  creamTint: '#F3EAD7',
  creamText: '#7A6849',
  /** Clear, sunny yellow for the Keep in Mind note; takes dark text. */
  sun: '#F7DC6F',
  blue: '#91AFB0',
  blueTint: '#E7EEF0',
  blueText: '#5C6F70',
  rose: '#DAA99B',
  roseTint: '#F2E2DE',
  roseText: '#80635B',
} as const;

/**
 * Soft lift for words of affirmation and encouragement, a little more than a
 * plain card so they float gently above the page.
 */
export const affirmationShadow =
  '0 1px 3px rgba(31, 42, 31, 0.06), 0 8px 24px rgba(31, 42, 31, 0.10)';

/** Evening: deep forest greens with soft warm light, never pure black. */
export const evening = {
  background: '#172019',
  surface: '#202B22',
  primary: '#9DB89A',
  primaryText: '#B5CDB2',
  ink: '#E9EFE5',
  inkSecondary: '#AEB9AC',
} as const;
