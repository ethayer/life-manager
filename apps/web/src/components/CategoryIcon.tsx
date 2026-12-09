import { Box } from '@mui/material';
import { type IconWeight, TagIcon } from '@phosphor-icons/react';
import { ICONS } from '../lib/categoryIcons';
import { useIconLibrary } from '../lib/iconLibrary';

/**
 * Any Phosphor icon by name, from the full set. Our own picks draw at
 * once; the rest wait for the set to load, holding their space.
 */
function LibraryGlyph({
  name,
  size,
  color,
}: {
  name: string;
  size: number;
  color?: string;
}) {
  const { library, failed } = useIconLibrary();
  const icon = library?.get(name);
  if (icon)
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 256 256"
        width={size}
        height={size}
        fill={color ?? 'currentColor'}
        aria-hidden
        // Paths only, from the bundled Phosphor set.
        dangerouslySetInnerHTML={{ __html: icon.body }}
      />
    );
  if (library || failed) return <TagIcon size={size} color={color} />;
  return <Box sx={{ width: size, height: size, flexShrink: 0 }} />;
}

/** A category's Phosphor icon by its stored name. */
export function CategoryIcon({
  name,
  size = 20,
  weight = 'duotone',
  color,
}: {
  name: string | undefined;
  size?: number;
  weight?: IconWeight;
  color?: string;
}) {
  const Glyph = name ? ICONS[name] : undefined;
  if (Glyph) return <Glyph size={size} weight={weight} color={color} />;
  if (name) return <LibraryGlyph name={name} size={size} color={color} />;
  return <TagIcon size={size} weight={weight} color={color} />;
}
