import { Platform } from "react-native";

export const typography = {
  fontFamily: {
    regular: Platform.select({ ios: "System", android: "sans-serif" }) || "System",
    medium: Platform.select({ ios: "System", android: "sans-serif-medium" }) || "System",
    semibold: Platform.select({ ios: "System", android: "sans-serif-medium" }) || "System",
    bold: Platform.select({ ios: "System", android: "sans-serif-bold" }) || "System",
  },
  sizes: {
    xs: 10,
    sm: 12,
    md: 14,
    lg: 16,
    xl: 18,
    xxl: 22,
    xxxl: 28,
    display: 36,
  },
  lineHeights: {
    xs: 14,
    sm: 16,
    md: 20,
    lg: 24,
    xl: 26,
    xxl: 30,
    xxxl: 36,
    display: 44,
  },
  weights: {
    regular: "400" as const,
    medium: "500" as const,
    semibold: "600" as const,
    bold: "700" as const,
  },
};

export type ThemeTypography = typeof typography;
