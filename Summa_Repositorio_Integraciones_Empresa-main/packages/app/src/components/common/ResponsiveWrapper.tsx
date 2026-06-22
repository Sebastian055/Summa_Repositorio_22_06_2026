// packages/app/src/components/common/ResponsiveWrapper.tsx
import React, { ReactNode } from 'react';
import { Box, useTheme, useMediaQuery, SxProps, Theme } from '@mui/material';

interface ResponsiveWrapperProps {
  children: ReactNode;
  mobile?: SxProps<Theme>;
  tablet?: SxProps<Theme>;
  desktop?: SxProps<Theme>;
}

export const ResponsiveWrapper: React.FC<ResponsiveWrapperProps> = ({ 
  children, 
  mobile = {}, 
  tablet = {}, 
  desktop = {} 
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));

  // Determinar los estilos según el tamaño de pantalla
  let currentSx: SxProps<Theme> = {};
  
  if (isMobile) {
    currentSx = mobile;
  } else if (isTablet) {
    currentSx = tablet;
  } else if (isDesktop) {
    currentSx = desktop;
  }

  return <Box sx={currentSx}>{children}</Box>;
};