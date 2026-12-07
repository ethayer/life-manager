import { Avatar } from '@mui/material';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

/** Initials on soft sage, for people in settings and lists. */
export function PersonAvatar({
  name,
  size = 40,
}: {
  name: string;
  size?: number;
}) {
  return (
    <Avatar
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        fontWeight: 500,
        bgcolor: 'background.default',
        color: 'text.primary',
      }}
    >
      {initials(name)}
    </Avatar>
  );
}
