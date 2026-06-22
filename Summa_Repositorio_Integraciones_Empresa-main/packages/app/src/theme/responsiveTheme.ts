// packages/app/src/theme/responsiveTheme.ts
import { createTheme } from '@mui/material/styles';

// Tipografía responsiva
const responsiveTypography = {
  h1: { fontSize: '2rem', '@media (min-width:600px)': { fontSize: '2.5rem' }, '@media (min-width:960px)': { fontSize: '3rem' } },
  h2: { fontSize: '1.75rem', '@media (min-width:600px)': { fontSize: '2rem' }, '@media (min-width:960px)': { fontSize: '2.5rem' } },
  h3: { fontSize: '1.5rem', '@media (min-width:600px)': { fontSize: '1.75rem' }, '@media (min-width:960px)': { fontSize: '2rem' } },
  h4: { fontSize: '1.25rem', '@media (min-width:600px)': { fontSize: '1.5rem' }, '@media (min-width:960px)': { fontSize: '1.75rem' } },
  h5: { fontSize: '1.1rem', '@media (min-width:600px)': { fontSize: '1.25rem' }, '@media (min-width:960px)': { fontSize: '1.5rem' } },
  h6: { fontSize: '1rem', '@media (min-width:600px)': { fontSize: '1.1rem' }, '@media (min-width:960px)': { fontSize: '1.25rem' } },
  body1: { fontSize: '0.875rem', '@media (min-width:600px)': { fontSize: '1rem' } },
  body2: { fontSize: '0.75rem', '@media (min-width:600px)': { fontSize: '0.875rem' } },
  button: { fontSize: '0.75rem', '@media (min-width:600px)': { fontSize: '0.875rem' } },
};

// Espaciado responsivo
const responsiveSpacing = {
  spacing: (factor: number) => `${0.25 * factor}rem`,
};

export const createResponsiveTheme = (mode: 'light' | 'dark') => createTheme({
  palette: { mode },
  typography: responsiveTypography,
  spacing: responsiveSpacing.spacing,
  breakpoints: {
    values: { xs: 0, sm: 600, md: 960, lg: 1280, xl: 1920 },
  },
  components: {
    MuiContainer: {
      styleOverrides: {
        root: {
          paddingLeft: '8px',
          paddingRight: '8px',
          '@media (min-width:600px)': {
            paddingLeft: '16px',
            paddingRight: '16px',
          },
          '@media (min-width:960px)': {
            paddingLeft: '24px',
            paddingRight: '24px',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: '8px',
          '@media (min-width:600px)': {
            borderRadius: '12px',
          },
        },
      },
    },
    MuiCardContent: {
      styleOverrides: {
        root: {
          padding: '12px',
          '&:last-child': { paddingBottom: '12px' },
          '@media (min-width:600px)': {
            padding: '16px',
            '&:last-child': { paddingBottom: '16px' },
          },
          '@media (min-width:960px)': {
            padding: '24px',
            '&:last-child': { paddingBottom: '24px' },
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          padding: '4px 8px',
          '@media (min-width:600px)': {
            padding: '6px 16px',
          },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          padding: '6px 8px',
          '@media (min-width:600px)': {
            padding: '8px 12px',
          },
          '@media (min-width:960px)': {
            padding: '12px 16px',
          },
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: {
          padding: '12px 16px',
          '@media (min-width:600px)': {
            padding: '16px 24px',
          },
        },
      },
    },
    MuiDialogContent: {
      styleOverrides: {
        root: {
          padding: '12px 16px',
          '@media (min-width:600px)': {
            padding: '16px 24px',
          },
        },
      },
    },
    MuiDialogActions: {
      styleOverrides: {
        root: {
          padding: '8px 12px',
          '@media (min-width:600px)': {
            padding: '8px 16px',
          },
        },
      },
    },
  },
});