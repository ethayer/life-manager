import { Card, CardContent, Typography } from '@mui/material';

export function EmptyState({ children }: { children: string }) {
  return (
    <Card>
      <CardContent sx={{ py: 5, textAlign: 'center' }}>
        <Typography color="text.secondary">{children}</Typography>
      </CardContent>
    </Card>
  );
}
