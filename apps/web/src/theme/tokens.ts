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
  blue: '#91AFB0',
  blueTint: '#E7EEF0',
  blueText: '#5C6F70',
  rose: '#DAA99B',
  roseTint: '#F2E2DE',
  roseText: '#80635B',
} as const;

/** Evening: deep forest greens with soft warm light, never pure black. */
export const evening = {
  background: '#172019',
  surface: '#202B22',
  primary: '#9DB89A',
  primaryText: '#B5CDB2',
  ink: '#E9EFE5',
  inkSecondary: '#AEB9AC',
} as const;
