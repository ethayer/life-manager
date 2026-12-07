import { type IconWeight, TagIcon } from '@phosphor-icons/react';
import { ICONS } from '../lib/categoryIcons';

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
  const Glyph = (name && ICONS[name]) || TagIcon;
  return <Glyph size={size} weight={weight} color={color} />;
}
