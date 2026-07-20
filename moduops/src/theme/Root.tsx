import React from 'react';
import MuiThemeProvider from './MuiThemeProvider';

// Wrap the entire Docusaurus app with MUI ThemeProvider
export default function Root({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  return <MuiThemeProvider>{children}</MuiThemeProvider>;
}
