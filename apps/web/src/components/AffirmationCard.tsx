import { Box, Fade, Stack, Typography } from '@mui/material';
import { LeafIcon } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { useKindPick } from '../lib/kindWords';
import { CategoryIcon } from './CategoryIcon';
import { affirmationShadow, sage } from '../theme/tokens';

/**
 * The colours kind-words cards take, in order down a page: the first card
 * on a page is cream, the second blue, then sage, then rose, then cream
 * again.
 */
const LOOKS = [
  { bg: sage.creamTint, icon: sage.creamText },
  { bg: sage.blueTint, icon: sage.blueText },
  { bg: sage.primaryTint, icon: sage.primaryText },
  { bg: sage.roseTint, icon: sage.roseText },
] as const;

/**
 * A card of kind words. On phones it is a full-bleed banner: the background
 * reaches the screen's edges while the words keep the page column. From
 * tablet width up it is a regular rounded card.
 */
export function AffirmationCard({
  children,
  n = 0,
  icon: Icon = LeafIcon,
  iconName,
  bleed,
  role,
}: {
  children: string;
  /** Which kind-words card this is on the page, from 0; picks its colour. */
  n?: number;
  icon?: typeof LeafIcon;
  /** The phrase's own icon, by Phosphor name; wins over `icon`. */
  iconName?: string | null;
  /**
   * The side padding of the column it sits in, in px, when that column is
   * not the page's main area (such as the task panel). Left out, the card
   * reaches the main area's edges.
   */
  bleed?: number;
  role?: 'status';
}) {
  const look = LOOKS[n % LOOKS.length];
  return (
    <Box
      data-affirmation-card
      sx={{
        // Shifted with left/width, not margins: Stack resets its children's
        // margins. The app shell makes the main area a size container.
        position: 'relative',
        left: { xs: bleed == null ? 'calc(50% - 50cqw)' : -bleed, sm: 0 },
        width: {
          xs: bleed == null ? '100cqw' : `calc(100% + ${bleed * 2}px)`,
          sm: '100%',
        },
        px: { xs: bleed == null ? 'calc(50cqw - 50%)' : `${bleed}px`, sm: 2 },
        borderRadius: { xs: 0, sm: '20px' },
        py: 2,
        minHeight: 64,
        display: 'flex',
        alignItems: 'center',
        bgcolor: look.bg,
        color: sage.ink,
        boxShadow: affirmationShadow,
      }}
    >
      {/* When the words change, they softly fade over. */}
      <Fade in key={children} timeout={600}>
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ alignItems: 'center' }}
          role={role}
        >
          <Box sx={{ display: 'flex', flexShrink: 0 }}>
            {iconName ? (
              <CategoryIcon
                name={iconName}
                size={24}
                weight="duotone"
                color={look.icon}
              />
            ) : (
              <Icon size={24} weight="duotone" color={look.icon} />
            )}
          </Box>
          <Typography
            sx={{
              fontFamily: (t) => t.typography.h1.fontFamily,
              fontSize: '1.125rem',
              textWrap: 'pretty',
            }}
          >
            {children}
          </Typography>
        </Stack>
      </Fade>
    </Box>
  );
}

/**
 * With Many places, a card at the end of every page but Today (which has
 * its own between its lists). Its colour follows the cards above it.
 */
export function PageEndCard({ pathname }: { pathname: string }) {
  const words = useKindPick('pageEnd', { seed: `end:${pathname}` });
  const ref = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const main = ref.current?.parentElement;
    if (!main) return;
    // Cards above show up as their words load, so keep counting.
    const count = () =>
      setN(
        main.querySelectorAll('[data-affirmation-card]').length -
          (ref.current?.querySelector('[data-affirmation-card]') ? 1 : 0),
      );
    count();
    const watch = new MutationObserver(count);
    watch.observe(main, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, [pathname, words]);
  if (pathname === '/' || !words) return null;
  return (
    <Box ref={ref} sx={{ mt: 4 }}>
      <AffirmationCard n={n} iconName={words.icon}>
        {words.text}
      </AffirmationCard>
    </Box>
  );
}
