import { sage } from '../theme/tokens';

/** A strong category color never carries text, so each has a tint and a text shade. */
const LOOKS: Record<string, { tint: string; text: string }> = {
  [sage.primary.toLowerCase()]: {
    tint: sage.background,
    text: sage.primaryText,
  },
  [sage.rose.toLowerCase()]: { tint: sage.roseTint, text: sage.roseText },
  [sage.blue.toLowerCase()]: { tint: sage.blueTint, text: sage.blueText },
  [sage.cream.toLowerCase()]: { tint: sage.creamTint, text: sage.creamText },
};

export function categoryLook(color: string | undefined) {
  return (
    LOOKS[(color ?? '').toLowerCase()] ?? {
      tint: sage.background,
      text: sage.primaryText,
    }
  );
}
