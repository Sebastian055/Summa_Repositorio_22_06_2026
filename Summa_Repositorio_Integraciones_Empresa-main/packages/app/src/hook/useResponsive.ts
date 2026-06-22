// packages/app/src/hooks/useResponsive.ts

import { useTheme, useMediaQuery } from '@mui/material';

export const useResponsive = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));

  return {
    isMobile,
    isTablet,
    isDesktop,
    // Valor responsive: responsive({ mobile: 1, tablet: 2, desktop: 3 })
    responsive: <T,>(values: { mobile: T; tablet?: T; desktop: T }): T => {
      if (isMobile) return values.mobile;
      if (isTablet && values.tablet !== undefined) return values.tablet;
      return values.desktop;
    },
    // Espaciado responsive
    spacing: (mobile: number, tablet?: number, desktop?: number): number => {
      if (isMobile) return mobile;
      if (isTablet && tablet !== undefined) return tablet;
      return desktop !== undefined ? desktop : mobile;
    },
  };
};