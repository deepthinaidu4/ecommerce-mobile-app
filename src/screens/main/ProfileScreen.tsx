import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useDispatch, useSelector } from "react-redux";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { RootStackParamList } from "../../navigation/types";
import { useTheme } from "../../theme/useTheme";
import { RootState } from "../../store";
import { clearCredentials, setCredentials } from "../../store/slices/authSlice";
import { api } from "../../services/api";

export default function ProfileScreen() {
  const { colors, typography } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  const user = useSelector((state: RootState) => state.auth.user);
  
  const [isEditing, setIsEditing] = useState(false);
  const [firstName, setFirstName] = useState(user?.firstName || "");
  const [lastName, setLastName] = useState(user?.lastName || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [updating, setUpdating] = useState(false);

  // Profile update mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (payload: { firstName: string; lastName: string; phone?: string }) => {
      const res = await api.put("/auth/profile", payload);
      return res.data.data;
    },
    onSuccess: (updatedUser) => {
      // Reload redux credentials
      const token = queryClient.getQueryData(["accessToken"]) as string || "";
      const refreshToken = queryClient.getQueryData(["refreshToken"]) as string || "";
      dispatch(setCredentials({ user: updatedUser, token, refreshToken }));
      setIsEditing(false);
      Alert.alert("Success", "Profile updated successfully!");
    },
    onError: (err: any) => {
      Alert.alert("Error", err.response?.data?.message || "Failed to update profile");
    },
    onSettled: () => {
      setUpdating(false);
    },
  });

  const handleUpdate = () => {
    if (!firstName.trim() || !lastName.trim()) {
      Alert.alert("Error", "First name and last name are required.");
      return;
    }
    setUpdating(true);
    updateProfileMutation.mutate({
      firstName,
      lastName,
      phone: phone || undefined,
    });
  };

  const handleLogout = async () => {
    Alert.alert("Logout", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          try {
            const refreshToken = await AsyncStorage.getItem("refreshToken");
            if (refreshToken) {
              // Revoke on backend
              await api.post("/auth/logout", { refreshToken });
            }
          } catch (err) {
            console.log("Failed to notify logout on backend", err);
          } finally {
            // Clean up storage
            await AsyncStorage.removeItem("accessToken");
            await AsyncStorage.removeItem("refreshToken");
            
            // Invalidate queries
            queryClient.clear();

            // Clear Redux
            dispatch(clearCredentials());
          }
        },
      },
    ]);
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.scrollContent}>
      {/* User Header Details Card */}
      <View style={[styles.profileCard, { backgroundColor: colors.surface }]}>
        <View style={[styles.avatarCircle, { backgroundColor: colors.primary + "15" }]}>
          <Ionicons name="person" size={48} color={colors.primary} />
        </View>

        {!isEditing ? (
          <View style={styles.infoContainer}>
            <Text style={[styles.userName, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
              {user?.firstName} {user?.lastName}
            </Text>
            <Text style={[styles.userEmail, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
              {user?.email}
            </Text>
            {user?.phone ? (
              <Text style={[styles.userPhone, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
                Phone: {user.phone}
              </Text>
            ) : null}
            <TouchableOpacity
              style={[styles.editBtn, { borderColor: colors.primary }]}
              onPress={() => {
                setFirstName(user?.firstName || "");
                setLastName(user?.lastName || "");
                setPhone(user?.phone || "");
                setIsEditing(true);
              }}
            >
              <Ionicons name="create-outline" size={16} color={colors.primary} style={{ marginRight: 6 }} />
              <Text style={[styles.editBtnText, { color: colors.primary, fontFamily: typography.fontFamily.bold }]}>
                Edit Profile
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.formContainer}>
            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.text, fontFamily: typography.fontFamily.regular }]}
              placeholder="First Name"
              placeholderTextColor={colors.textMuted}
              value={firstName}
              onChangeText={setFirstName}
            />
            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.text, fontFamily: typography.fontFamily.regular }]}
              placeholder="Last Name"
              placeholderTextColor={colors.textMuted}
              value={lastName}
              onChangeText={setLastName}
            />
            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.text, fontFamily: typography.fontFamily.regular }]}
              placeholder="Phone (optional)"
              placeholderTextColor={colors.textMuted}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
            
            <View style={styles.formActions}>
              <TouchableOpacity
                style={[styles.formBtnCancel, { borderColor: colors.border }]}
                onPress={() => setIsEditing(false)}
                disabled={updating}
              >
                <Text style={[styles.formBtnCancelText, { color: colors.text, fontFamily: typography.fontFamily.medium }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.formBtnSave, { backgroundColor: colors.primary }]}
                onPress={handleUpdate}
                disabled={updating}
              >
                {updating ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={[styles.formBtnSaveText, { fontFamily: typography.fontFamily.bold }]}>
                    Save Changes
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* Profile Options List */}
      <View style={[styles.optionsCard, { backgroundColor: colors.surface }]}>
        <TouchableOpacity
          style={[styles.optionRow, { borderBottomColor: colors.border }]}
          onPress={() => navigation.navigate("AddressList")}
        >
          <View style={styles.optionLeft}>
            <Ionicons name="location-outline" size={22} color={colors.text} style={styles.optionIcon} />
            <Text style={[styles.optionText, { color: colors.text, fontFamily: typography.fontFamily.medium }]}>
              Saved Addresses
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.optionRow, { borderBottomColor: colors.border }]}
          onPress={() => navigation.navigate("Notifications")}
        >
          <View style={styles.optionLeft}>
            <Ionicons name="notifications-outline" size={22} color={colors.text} style={styles.optionIcon} />
            <Text style={[styles.optionText, { color: colors.text, fontFamily: typography.fontFamily.medium }]}>
              Notifications
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.optionRow, { borderBottomColor: colors.border }]}
          onPress={() => navigation.navigate("Settings")}
        >
          <View style={styles.optionLeft}>
            <Ionicons name="settings-outline" size={22} color={colors.text} style={styles.optionIcon} />
            <Text style={[styles.optionText, { color: colors.text, fontFamily: typography.fontFamily.medium }]}>
              Settings
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Logout button */}
      <TouchableOpacity
        style={[styles.logoutBtn, { borderColor: colors.error }]}
        onPress={handleLogout}
      >
        <Ionicons name="log-out-outline" size={20} color={colors.error} style={{ marginRight: 8 }} />
        <Text style={[styles.logoutText, { color: colors.error, fontFamily: typography.fontFamily.bold }]}>
          Logout
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  profileCard: {
    padding: 24,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  avatarCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  infoContainer: {
    alignItems: "center",
    width: "100%",
  },
  userName: {
    fontSize: 20,
    textAlign: "center",
  },
  userEmail: {
    fontSize: 14,
    marginTop: 4,
    textAlign: "center",
  },
  userPhone: {
    fontSize: 14,
    marginTop: 2,
    textAlign: "center",
  },
  editBtn: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderRadius: 8,
    marginTop: 16,
    alignItems: "center",
  },
  editBtnText: {
    fontSize: 13,
  },
  formContainer: {
    width: "100%",
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 12,
  },
  formActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  formBtnCancel: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderRadius: 10,
    alignItems: "center",
  },
  formBtnCancelText: {
    fontSize: 14,
  },
  formBtnSave: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  formBtnSaveText: {
    color: "#fff",
    fontSize: 14,
  },
  optionsCard: {
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  optionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  optionLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  optionIcon: {
    marginRight: 16,
  },
  optionText: {
    fontSize: 15,
  },
  logoutBtn: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 20,
  },
  logoutText: {
    fontSize: 15,
  },
});
