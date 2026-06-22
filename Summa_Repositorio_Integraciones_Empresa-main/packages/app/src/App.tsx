// packages/app/src/App.tsx

import React, { useEffect, useState } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './AppRoutes';

export default function App() {
  const [mode, setMode] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const savedTheme = localStorage.getItem('themeMode') as 'light' | 'dark';
    if (savedTheme) setMode(savedTheme);
    
    const handleThemeChange = (e: CustomEvent) => setMode(e.detail.theme);
    window.addEventListener('theme-change', handleThemeChange as EventListener);
    return () => window.removeEventListener('theme-change', handleThemeChange as EventListener);
  }, []);

  const theme = createTheme({
    palette: { mode, primary: { main: '#1976d2' }, secondary: { main: '#dc004e' } },
    breakpoints: { values: { xs: 0, sm: 600, md: 960, lg: 1280, xl: 1920 } },
    components: {
      MuiContainer: {
        styleOverrides: { root: { paddingLeft: 8, paddingRight: 8, '@media (min-width:600px)': { paddingLeft: 16, paddingRight: 16 } } }
      },
      MuiCardContent: {
        styleOverrides: { root: { padding: 12, '&:last-child': { paddingBottom: 12 }, '@media (min-width:600px)': { padding: 16 } } }
      },
      MuiButton: {
        styleOverrides: { root: { padding: '4px 8px', '@media (min-width:600px)': { padding: '6px 16px' } } }
      },
    },
  });

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ThemeProvider>
  );
}