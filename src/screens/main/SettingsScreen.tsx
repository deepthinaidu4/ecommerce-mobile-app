import React, { useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  Switch,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useDispatch, useSelector } from "react-redux";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTheme } from "../../theme/useTheme";
import { RootState } from "../../store";
import { setSettings, toggleDarkMode } from "../../store/slices/authSlice";
import { api } from "../../services/api";

export default function SettingsScreen() {
  const { colors, typography } = useTheme();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  // Read current settings from Redux
  const { darkMode, notificationEnabled } = useSelector((state: RootState) => state.auth);

  // Fetch settings from backend
  const { isLoading } = useQuery({
    queryKey: ["user-settings"],
    queryFn: async () => {
      const res = await api.get("/users/settings");
      const settings = res.data.data;
      if (settings) {
        dispatch(setSettings(settings));
      }
      return settings;
    },
  });

  // Settings update mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (payload: { darkMode?: boolean; notificationEnabled?: boolean }) => {
      const res = await api.put("/users/settings", payload);
      return res.data.data;
    },
    onSuccess: (updatedSettings) => {
      dispatch(setSettings(updatedSettings));
      queryClient.invalidateQueries({ queryKey: ["user-settings"] });
    },
    onError: (err: any) => {
      Alert.alert("Error", err.response?.data?.message || "Failed to update settings");
    },
  });

  const handleDarkModeToggle = () => {
    const nextVal = !darkMode;
    dispatch(toggleDarkMode()); // Local toggle for instant feedback
    updateSettingsMutation.mutate({ darkMode: nextVal });
  };

  const handleNotificationsToggle = () => {
    const nextVal = !notificationEnabled;
    updateSettingsMutation.mutate({ notificationEnabled: nextVal });
  };

  if (isLoading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.scrollContent}>
      {/* Title */}
      <Text style={[styles.title, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
        Application Settings
      </Text>

      {/* Preferences Group */}
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Text style={[styles.groupTitle, { color: colors.primary, fontFamily: typography.fontFamily.semibold }]}>
          Preferences
        </Text>

        {/* Dark Mode Row */}
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <View style={styles.rowLeft}>
            <Ionicons name="moon-outline" size={22} color={colors.text} style={styles.rowIcon} />
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowTitle, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
                Dark Mode
              </Text>
              <Text style={[styles.rowDesc, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
                Switch theme to deep blacks for night use.
              </Text>
            </View>
          </View>
          <Switch
            trackColor={{ false: colors.border, true: colors.primary + "60" }}
            thumbColor={darkMode ? colors.primary : "#f4f3f4"}
            onValueChange={handleDarkModeToggle}
            value={darkMode}
          />
        </View>

        {/* Push Notifications Row */}
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <Ionicons name="notifications-outline" size={22} color={colors.text} style={styles.rowIcon} />
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowTitle, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
                Push Notifications
              </Text>
              <Text style={[styles.rowDesc, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
                Receive alerts for orders, offers, and discounts.
              </Text>
            </View>
          </View>
          <Switch
            trackColor={{ false: colors.border, true: colors.primary + "60" }}
            thumbColor={notificationEnabled ? colors.primary : "#f4f3f4"}
            onValueChange={handleNotificationsToggle}
            value={notificationEnabled}
          />
        </View>
      </View>

      {/* Info Group */}
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Text style={[styles.groupTitle, { color: colors.primary, fontFamily: typography.fontFamily.semibold }]}>
          Information
        </Text>

        {/* App Version Row */}
        <View style={[styles.infoRow, { borderBottomColor: colors.border }]}>
          <Text style={[styles.infoLabel, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
            App Version
          </Text>
          <Text style={[styles.infoVal, { color: colors.textMuted, fontFamily: typography.fontFamily.medium }]}>
            1.0.0 (Build 42)
          </Text>
        </View>

        {/* Developer Sandbox Row */}
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
            Environment
          </Text>
          <Text style={[styles.infoVal, { color: colors.textMuted, fontFamily: typography.fontFamily.medium }]}>
            Development Sandbox
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: {
    padding: 20,
  },
  title: {
    fontSize: 20,
    marginBottom: 20,
  },
  card: {
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  groupTitle: {
    fontSize: 12,
    letterSpacing: 1.2,
    marginVertical: 10,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  rowLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 16,
  },
  rowIcon: {
    marginRight: 16,
  },
  rowTextCol: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 14,
    marginBottom: 2,
  },
  rowDesc: {
    fontSize: 11,
    lineHeight: 15,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  infoLabel: {
    fontSize: 14,
  },
  infoVal: {
    fontSize: 13,
  },
});
