import React from 'react';
import { Alert, Button } from '@mui/material';
import { Refresh as RefreshIcon } from '@mui/icons-material';

interface XchangeErrorProps {
  message?: string;
  onRetry: () => void;
}

export function XchangeError({
  message = 'Something went wrong while loading Xchange data.',
  onRetry,
}: XchangeErrorProps): React.ReactElement {
  return (
    <Alert
      severity="error"
      action={
        <Button
          color="inherit"
          size="small"
          startIcon={<RefreshIcon />}
          onClick={onRetry}
        >
          Retry
        </Button>
      }
    >
      {message}
    </Alert>
  );
}

export default XchangeError;
