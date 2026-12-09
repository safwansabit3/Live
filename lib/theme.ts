import { createDarkTheme, createLightTheme, type BrandVariants } from '@fluentui/react-components';

export const brandRamp: BrandVariants = {
  10: '#0d0a29',
  20: '#1b1552',
  30: '#2a207b',
  40: '#392ba4',
  50: '#4836cd',
  60: '#5547d0',
  70: '#6457d9',
  80: '#796de0',
  90: '#8e83e6',
  100: '#a399ec',
  110: '#b8aff2',
  120: '#cdc5f7',
  130: '#d9d3f9',
  140: '#e5e1fb',
  150: '#f0effd',
  160: '#faf9ff',
};

export const lightTheme = createLightTheme(brandRamp);
export const darkTheme = createDarkTheme(brandRamp);
