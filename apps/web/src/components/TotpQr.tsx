import { Box, Stack, Typography } from '@mui/material';
import type { TotpSetup } from '@sage/shared';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

/** The QR code for an authenticator app, with the key to type in by hand. */
export function TotpQr({ setup }: { setup: TotpSetup }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    void QRCode.toDataURL(setup.uri, { margin: 1, width: 200 }).then((url) => {
      if (current) setSrc(url);
    });
    return () => {
      current = false;
    };
  }, [setup.uri]);

  return (
    <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
      <Box
        sx={{
          width: 200,
          height: 200,
          bgcolor: '#fff',
          borderRadius: 2,
          overflow: 'hidden',
        }}
      >
        {src && (
          <Box
            component="img"
            src={src}
            alt="QR code for your authenticator app"
            sx={{ width: 200, height: 200, display: 'block' }}
          />
        )}
      </Box>
      <Typography variant="body2" color="text.secondary">
        Can’t scan? Enter this key:
      </Typography>
      <Typography
        sx={{
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          letterSpacing: 1,
          wordBreak: 'break-all',
          textAlign: 'center',
        }}
      >
        {setup.secret.match(/.{1,4}/g)?.join(' ')}
      </Typography>
    </Stack>
  );
}
