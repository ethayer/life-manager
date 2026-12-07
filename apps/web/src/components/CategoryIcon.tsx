import {
  BriefcaseIcon,
  CoinsIcon,
  FlowerIcon,
  HeartbeatIcon,
  HouseIcon,
  type Icon,
  type IconWeight,
  ShoppingBagIcon,
  TagIcon,
  UsersThreeIcon,
} from '@phosphor-icons/react';

const ICONS: Record<string, Icon> = {
  House: HouseIcon,
  Heartbeat: HeartbeatIcon,
  Briefcase: BriefcaseIcon,
  Coins: CoinsIcon,
  UsersThree: UsersThreeIcon,
  ShoppingBag: ShoppingBagIcon,
  Flower: FlowerIcon,
};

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
