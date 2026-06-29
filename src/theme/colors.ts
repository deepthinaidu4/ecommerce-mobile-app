export const colors = {
  light: {
    primary: "#10B981", // Emerald Green
    primaryLight: "#D1FAE5",
    primaryDark: "#047857",
    accent: "#F59E0B", // Gold / Amber
    accentLight: "#FEF3C7",
    background: "#F9FAFB", // Cool Gray
    surface: "#FFFFFF", // Pure White
    surfaceCard: "#FFFFFF",
    text: "#111827", // Slate 900
    textSecondary: "#4B5563", // Gray 600
    textMuted: "#9CA3AF", // Gray 400
    border: "#E5E7EB", // Gray 200
    error: "#EF4444", // Red
    success: "#10B981",
    warning: "#F59E0B",
    info: "#3B82F6",
    cardShadow: "rgba(0, 0, 0, 0.05)",
    overlay: "rgba(0, 0, 0, 0.4)",
  },
  dark: {
    primary: "#34D399", // Mint / Emerald
    primaryLight: "#064E3B",
    primaryDark: "#059669",
    accent: "#FBBF24", // Amber Gold
    accentLight: "#78350F",
    background: "#0F172A", // Deep Slate 900
    surface: "#1E293B", // Slate 800
    surfaceCard: "#1E293B",
    text: "#F8FAFC", // Slate 50
    textSecondary: "#94A3B8", // Slate 400
    textMuted: "#64748B", // Slate 500
    border: "#334155", // Slate 700
    error: "#F87171", // Soft Red
    success: "#34D399",
    warning: "#FBBF24",
    info: "#60A5FA",
    cardShadow: "rgba(0, 0, 0, 0.3)",
    overlay: "rgba(0, 0, 0, 0.6)",
  },
};

export type ThemeColors = typeof colors.light;
