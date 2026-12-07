import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import { CopyIcon, DownloadSimpleIcon } from '@phosphor-icons/react';
import { useState } from 'react';

/** New recovery codes, shown once, with copy and download. */
export function RecoveryCodesView({
  codes,
  onDone,
  doneLabel = 'I’ve saved them',
}: {
  codes: string[];
  onDone: () => void;
  doneLabel?: string;
}) {
  const [copied, setCopied] = useState(false);
  const text = codes.join('\n');

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
  };
  const download = () => {
    const url = URL.createObjectURL(
      new Blob([`Sage recovery codes\n\n${text}\n`], { type: 'text/plain' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sage-recovery-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Stack spacing={2}>
      <Typography color="text.secondary">
        If you lose your phone, each of these codes signs you in once. Keep them
        somewhere safe, like a password manager. You won’t see them again.
      </Typography>
      <Box
        component="ul"
        aria-label="Recovery codes"
        sx={{
          m: 0,
          p: 2,
          listStyle: 'none',
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: 1,
          bgcolor: 'action.hover',
          borderRadius: 2,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          fontSize: 15,
          textAlign: 'center',
        }}
      >
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </Box>
      {copied && <Alert severity="success">Copied.</Alert>}
      <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', ml: -1.5 }}>
        <Button
          startIcon={<CopyIcon size={20} weight="light" />}
          onClick={() => void copy()}
        >
          Copy
        </Button>
        <Button
          startIcon={<DownloadSimpleIcon size={20} weight="light" />}
          onClick={download}
        >
          Download
        </Button>
      </Stack>
      <Button variant="contained" size="large" onClick={onDone}>
        {doneLabel}
      </Button>
    </Stack>
  );
}
