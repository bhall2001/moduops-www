import React from 'react';
import { Box, CircularProgress } from '@mui/material';

export function XchangeLoading(): React.ReactElement {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        p: 4,
      }}
    >
      <CircularProgress />
    </Box>
  );
}

export default XchangeLoading;
