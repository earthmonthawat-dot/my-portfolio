'use client';

import React from 'react';
import { ThemeProvider as MuiThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { ConfigProvider } from 'antd';
import { muiTheme, antdThemeConfig } from './theme';

interface AppThemeProviderProps {
  children: React.ReactNode;
}

export default function AppThemeProvider({ children }: AppThemeProviderProps) {
  return (
    <MuiThemeProvider theme={muiTheme}>
      <CssBaseline />
      <ConfigProvider theme={antdThemeConfig}>
        {children}
      </ConfigProvider>
    </MuiThemeProvider>
  );
}
