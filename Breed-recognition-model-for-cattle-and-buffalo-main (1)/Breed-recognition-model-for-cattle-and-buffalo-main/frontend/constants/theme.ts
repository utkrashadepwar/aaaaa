export const Colors = {
  primary: "#1B4D3E",
  primaryLight: "#E8F3EB",
  primaryDark: "#113329",
  secondary: "#C85A32",
  secondaryLight: "#F5E3D9",
  background: "#FAF9F6",
  surface: "#FFFFFF",
  border: "#E2E8F0",
  textMain: "#1A2B22",
  textMuted: "#5C6B62",
  success: "#2E7D32",
  warning: "#ED6C02",
  error: "#D32F2F",
  overlay: "rgba(27, 77, 62, 0.85)",
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  pill: 999,
};

export const FontFamily = {
  heading: "Outfit_700Bold",
  headingBold: "Outfit_800ExtraBold",
  headingMedium: "Outfit_600SemiBold",
  body: "Manrope_400Regular",
  bodyMedium: "Manrope_500Medium",
  bodyBold: "Manrope_700Bold",
};

export const Shadow = {
  soft: {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 3,
  },
  medium: {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 30,
    elevation: 6,
  },
};
