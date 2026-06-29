import React from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { RootStackParamList } from "../../navigation/types";
import { useTheme } from "../../theme/useTheme";
import { api } from "../../services/api";
import { Address } from "../../types";

export default function AddressListScreen() {
  const { colors, typography } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();

  // Fetch addresses
  const { data: addresses, isLoading, refetch } = useQuery<Address[]>({
    queryKey: ["addresses"],
    queryFn: async () => {
      const res = await api.get("/addresses");
      return res.data.data;
    },
  });

  // Refetch when focused
  useFocusEffect(
    React.useCallback(() => {
      refetch();
    }, [refetch])
  );

  // Set default address mutation
  const setDefaultMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.put(`/addresses/${id}`, { isDefault: true });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addresses"] });
      Alert.alert("Success", "Default address updated!");
    },
    onError: (err: any) => {
      Alert.alert("Error", err.response?.data?.message || "Failed to set default address");
    },
  });

  // Delete address mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.delete(`/addresses/${id}`);
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addresses"] });
      Alert.alert("Deleted", "Address removed successfully.");
    },
    onError: (err: any) => {
      Alert.alert("Error", err.response?.data?.message || "Failed to delete address");
    },
  });

  const handleDelete = (id: string) => {
    Alert.alert("Delete Address", "Are you sure you want to delete this address?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteMutation.mutate(id),
      },
    ]);
  };

  const renderAddressItem = ({ item }: { item: Address }) => {
    return (
      <View style={[styles.addressCard, { backgroundColor: colors.surface }]}>
        <View style={styles.cardHeader}>
          <View style={styles.labelRow}>
            <View style={[styles.labelBadge, { backgroundColor: colors.primary + "15" }]}>
              <Text style={[styles.labelText, { color: colors.primary, fontFamily: typography.fontFamily.bold }]}>
                {item.label || "Home"}
              </Text>
            </View>
            {item.isDefault && (
              <View style={[styles.defaultBadge, { backgroundColor: "#E8F5E9" }]}>
                <Text style={[styles.defaultText, { color: "#2E7D32", fontFamily: typography.fontFamily.semibold }]}>
                  Default
                </Text>
              </View>
            )}
          </View>

          <View style={styles.actionsRow}>
            <TouchableOpacity
              onPress={() => navigation.navigate("AddEditAddress", { addressId: item.id })}
              style={styles.actionBtn}
            >
              <Ionicons name="pencil" size={16} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.actionBtn}>
              <Ionicons name="trash-outline" size={16} color={colors.error} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={[styles.fullName, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
          {item.fullName}
        </Text>
        <Text style={[styles.addressDetails, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
          {item.street}, {item.city}, {item.state} - {item.pincode}
        </Text>
        <Text style={[styles.addressDetails, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
          Phone: {item.phone}
        </Text>

        {!item.isDefault && (
          <TouchableOpacity
            style={[styles.setDefaultBtn, { borderColor: colors.border }]}
            onPress={() => setDefaultMutation.mutate(item.id)}
          >
            <Text style={[styles.setDefaultTextBtn, { color: colors.text, fontFamily: typography.fontFamily.medium }]}>
              Set as Default
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderEmptyState = () => {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="map-outline" size={80} color={colors.textMuted} />
        <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
          No Saved Addresses
        </Text>
        <Text style={[styles.emptyText, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
          Add your delivery addresses to enjoy seamless and quick checkout.
        </Text>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
          onPress={() => navigation.navigate("AddEditAddress", {})}
        >
          <Text style={[styles.addBtnText, { fontFamily: typography.fontFamily.bold }]}>
            Add New Address
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={addresses}
          keyExtractor={(item) => item.id}
          renderItem={renderAddressItem}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={renderEmptyState}
        />
      )}

      {addresses && addresses.length > 0 && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.addNewAddressBtn, { backgroundColor: colors.primary }]}
            onPress={() => navigation.navigate("AddEditAddress", {})}
          >
            <Ionicons name="add" size={20} color="#fff" style={{ marginRight: 6 }} />
            <Text style={[styles.addNewAddressText, { fontFamily: typography.fontFamily.bold }]}>
              Add New Address
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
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
  listContainer: {
    padding: 16,
    paddingBottom: 100,
    flexGrow: 1,
  },
  addressCard: {
    padding: 16,
    borderRadius: 14,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  labelRow: {
    flexDirection: "row",
    gap: 8,
  },
  labelBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  labelText: {
    fontSize: 10,
    letterSpacing: 0.5,
  },
  defaultBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  defaultText: {
    fontSize: 10,
    letterSpacing: 0.5,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 8,
  },
  actionBtn: {
    padding: 4,
  },
  fullName: {
    fontSize: 15,
    marginBottom: 4,
  },
  addressDetails: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 2,
  },
  setDefaultBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
    marginTop: 14,
  },
  setDefaultTextBtn: {
    fontSize: 12,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: "transparent",
  },
  addNewAddressBtn: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  addNewAddressText: {
    color: "#fff",
    fontSize: 15,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 18,
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 24,
    paddingHorizontal: 32,
  },
  addBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  addBtnText: {
    color: "#fff",
    fontSize: 14,
  },
});
