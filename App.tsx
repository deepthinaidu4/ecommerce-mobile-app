import React, { useEffect, useState } from "react";
import { Provider, useDispatch, useSelector } from "react-redux";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NavigationContainer } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { store, RootState } from "./src/store";
import AppNavigator from "./src/navigation/AppNavigator";
import { setCredentials, clearCredentials, setSettings } from "./src/store/slices/authSlice";
import { api } from "./src/services/api";
import { useTheme } from "./src/theme/useTheme";
import { notificationService } from "./src/services/notificationService";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AppContent() {
  const [initializing, setInitializing] = useState(true);
  const dispatch = useDispatch();
  const { colors } = useTheme();

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const accessToken = await AsyncStorage.getItem("accessToken");
        const refreshToken = await AsyncStorage.getItem("refreshToken");

        if (accessToken && refreshToken) {
          // Verify/load latest profile details
          const profileRes = await api.get("/auth/profile", {
            headers: { Authorization: `Bearer ${accessToken}` },
          });

          if (profileRes.data.success) {
            const user = profileRes.data.data;

            // Load settings
            try {
              const settingsRes = await api.get("/users/settings", {
                headers: { Authorization: `Bearer ${accessToken}` },
              });
              if (settingsRes.data.success) {
                dispatch(setSettings(settingsRes.data.data));
              }
            } catch (settingsError) {
              console.log("Failed to load settings during init:", settingsError);
            }

            dispatch(
              setCredentials({
                user,
                token: accessToken,
                refreshToken,
              })
            );

            // Register device for notifications
            try {
              await notificationService.registerDevice(user.id);
            } catch (deviceError) {
              console.log("Failed to register device during init:", deviceError);
            }
          } else {
            // Clear storage if invalid response
            await AsyncStorage.removeItem("accessToken");
            await AsyncStorage.removeItem("refreshToken");
            dispatch(clearCredentials());
          }
        }
      } catch (error) {
        console.log("Error initializing auth:", error);
        // On error, clear credentials to force login (e.g. if token expired and refresh fails)
        await AsyncStorage.removeItem("accessToken");
        await AsyncStorage.removeItem("refreshToken");
        dispatch(clearCredentials());
      } finally {
        setInitializing(false);
      }
    };

    initializeAuth();
  }, [dispatch]);

  if (initializing) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <AppNavigator />
      <StatusBar style="auto" />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <AppContent />
      </QueryClientProvider>
    </Provider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
