import { Box } from '@mui/material';
import { TagIcon } from '@phosphor-icons/react';
import { DEFAULT_ICON_WEIGHT, type IconWeight } from '@sage/shared';
import { ICONS } from '../lib/categoryIcons';
import { useIconBodies } from '../lib/iconLibrary';

/**
 * Any Phosphor icon by name, from the full set. Our own picks draw at
 * once; the rest wait for their weight to load, holding their space.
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
        // Paths only, from the bundled Phosphor set.
        dangerouslySetInnerHTML={{ __html: body }}
      />
    );
  if (bodies || failed)
    return <TagIcon size={size} weight={weight} color={color} />;
  return <Box sx={{ width: size, height: size, flexShrink: 0 }} />;
}

/** A category's Phosphor icon by its stored name, in its weight. */
export function CategoryIcon({
  name,
  size = 20,
  weight,
  color,
}: {
  name: string | undefined;
  size?: number;
  /** The category's iconWeight; duotone when it has none. */
  weight?: IconWeight | null;
  color?: string;
}) {
  const w = weight ?? DEFAULT_ICON_WEIGHT;
  const Glyph = name ? ICONS[name] : undefined;
  if (Glyph) return <Glyph size={size} weight={w} color={color} />;
  if (name)
    return <LibraryGlyph name={name} size={size} weight={w} color={color} />;
  return <TagIcon size={size} weight={w} color={color} />;
}
