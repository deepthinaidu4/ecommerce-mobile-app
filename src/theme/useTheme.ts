import { useColorScheme } from "react-native";
import { useSelector } from "react-redux";
import { RootState } from "../store";
import { colors } from "./colors";
import { typography } from "./typography";

export const useTheme = () => {
  const systemScheme = useColorScheme();
  const userDarkMode = useSelector((state: RootState) => state.auth.darkMode);
  
  // If userDarkMode is null/undefined (e.g. not loaded), fallback to system theme
  const isDark = userDarkMode !== undefined ? userDarkMode : (systemScheme === "dark");
  
  const activeColors = isDark ? colors.dark : colors.light;
  
  return {
    isDark,
    colors: activeColors,
    typography,
  };
};
