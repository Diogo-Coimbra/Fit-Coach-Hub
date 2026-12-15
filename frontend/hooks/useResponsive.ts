import { Platform, useWindowDimensions } from 'react-native';

export interface ResponsiveInfo {
  width: number;
  height: number;
  isWeb: boolean;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isWideDesktop: boolean;
}

/**
 * Hook responsivo para adaptar o layout na Web Desktop sem afetar iOS/Android.
 */
export function useResponsive(): ResponsiveInfo {
  const { width, height } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isDesktop = isWeb && width >= 960;
  const isWideDesktop = isWeb && width >= 1360;
  const isTablet = isWeb && width >= 680 && width < 960;
  const isMobile = !isWeb || width < 680;

  return {
    width,
    height,
    isWeb,
    isMobile,
    isTablet,
    isDesktop,
    isWideDesktop,
  };
}
