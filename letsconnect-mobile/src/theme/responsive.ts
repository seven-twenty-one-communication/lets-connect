import {useWindowDimensions} from 'react-native';

export function useResponsive() {
  const {width, height} = useWindowDimensions();
  const isTablet = width >= 600;
  const isLandscape = width > height;
  const columns = isTablet ? (isLandscape ? 3 : 2) : 2;
  const contentWidth = isTablet ? Math.min(width - 48, 920) : width;
  const pagePadding = isTablet ? 24 : 16;

  return {width, height, isTablet, isLandscape, columns, contentWidth, pagePadding};
}
