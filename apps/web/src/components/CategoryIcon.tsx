import { Box } from '@mui/material';
import { TagIcon } from '@phosphor-icons/react';
import { DEFAULT_ICON_WEIGHT, type IconWeight } from '@sage/shared';
import { ICONS } from '../lib/categoryIcons';
import { useIconBodies } from '../lib/iconLibrary';
import { useSession } from '../lib/session';

/**
 * Any icon by name, from the full set: Phosphor's and our own. The picks
 * draw at once; the rest wait for their weight to load, holding their space.
 */
function LibraryGlyph({
  name,
  size,
  weight,
  color,
}: {
  name: string;
  size: number;
  weight: IconWeight;
  color?: string;
}) {
  const { bodies, failed } = useIconBodies(weight);
  const body = bodies?.get(name);
  if (body)
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 256 256"
        width={size}
        height={size}
        fill={color ?? 'currentColor'}
        aria-hidden
        // Paths only, from the bundled icon files.
        dangerouslySetInnerHTML={{ __html: body }}
      />
    );
  if (bodies || failed)
    return <TagIcon size={size} weight={weight} color={color} />;
  return <Box sx={{ width: size, height: size, flexShrink: 0 }} />;
}

/** The weight you picked in Settings, for every category icon. */
export function useIconWeight(): IconWeight {
  const { state } = useSession();
  return (
    (state.status === 'signedIn' && state.user.iconWeight) ||
    DEFAULT_ICON_WEIGHT
  );
}

/** A category's Phosphor icon by its stored name, in your icon weight. */
export function CategoryIcon({
  name,
  size = 20,
  weight,
  color,
}: {
  name: string | undefined;
  size?: number;
  /** Only to show another weight, as Settings does; else your own. */
  weight?: IconWeight;
  color?: string;
}) {
  const yours = useIconWeight();
  const w = weight ?? yours;
  const Glyph = name ? ICONS[name] : undefined;
  if (Glyph) return <Glyph size={size} weight={w} color={color} />;
  if (name)
    return <LibraryGlyph name={name} size={size} weight={w} color={color} />;
  return <TagIcon size={size} weight={w} color={color} />;
}
