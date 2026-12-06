/** Placeholder until the affirmations rules engine exists. */
export function greetingFor(date = new Date()): string {
  const h = date.getHours();
  if (h < 5) return 'Still up? Be gentle with yourself';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 22) return 'Good evening';
  return 'Time to rest';
}
