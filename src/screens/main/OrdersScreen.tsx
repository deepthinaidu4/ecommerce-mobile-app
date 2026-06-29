import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { RootStackParamList } from "../../navigation/types";
import { useTheme } from "../../theme/useTheme";
import { api } from "../../services/api";
import { Order } from "../../types";
import { formatCurrency } from "../../utils";

export default function OrdersScreen() {
  const { colors, typography } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [activeTab, setActiveTab] = useState<"active" | "past">("active");

  // Fetch customer orders
  const { data: orders, isLoading, refetch, isRefetching } = useQuery<Order[]>({
    queryKey: ["orders"],
    queryFn: async () => {
      const res = await api.get("/orders/customer");
      return res.data.data;
    },
  });

  const getFilteredOrders = () => {
    if (!orders) return [];
    
    const activeStatuses = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "OUT_FOR_DELIVERY"];
    const pastStatuses = ["DELIVERED", "CANCELED", "REFUNDED"];

    if (activeTab === "active") {
      return orders.filter((order) => activeStatuses.includes(order.status));
    } else {
      return orders.filter((order) => pastStatuses.includes(order.status));
    }
  };

  const getStatusColor = (status: Order["status"]) => {
    switch (status) {
      case "PENDING":
        return { bg: "#FFF9C4", text: "#F57F17" }; // Yellow
      case "CONFIRMED":
        return { bg: "#E3F2FD", text: "#0D47A1" }; // Blue
      case "PROCESSING":
        return { bg: "#E8F5E9", text: "#1B5E20" }; // Green
      case "SHIPPED":
        return { bg: "#F3E5F5", text: "#4A148C" }; // Purple
      case "OUT_FOR_DELIVERY":
        return { bg: "#E0F7FA", text: "#006064" }; // Cyan
      case "DELIVERED":
        return { bg: "#E8F5E9", text: "#2E7D32" }; // Deep Green
      case "CANCELED":
        return { bg: "#FFEBEE", text: "#C62828" }; // Red
      case "REFUNDED":
        return { bg: "#EFEBE9", text: "#4E342E" }; // Brown
      default:
        return { bg: "#ECEFF1", text: "#37474F" };
    }
  };

  const filteredOrders = getFilteredOrders();

  const renderOrderItem = ({ item }: { item: Order }) => {
    const statusStyle = getStatusColor(item.status);
    const dateStr = new Date(item.createdAt).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    
    // Sum items count
    const itemCount = item.items ? item.items.reduce((sum, i) => sum + i.quantity, 0) : 0;
    const firstItemName = item.items?.[0]?.name || "Product";
    const displayName = itemCount > 1 ? `${firstItemName} +${itemCount - 1} items` : firstItemName;

    return (
      <TouchableOpacity
        style={[styles.orderCard, { backgroundColor: colors.surface }]}
        onPress={() => navigation.navigate("OrderDetails", { orderId: item.id })}
      >
        <View style={styles.cardHeader}>
          <View>
            <Text style={[styles.orderId, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
              Order #{item.orderId || item.id.substring(0, 8).toUpperCase()}
            </Text>
            <Text style={[styles.orderDate, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
              Placed on {dateStr}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
            <Text style={[styles.statusText, { color: statusStyle.text, fontFamily: typography.fontFamily.semibold }]}>
              {item.status}
            </Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.cardContent}>
          <Ionicons name="basket" size={24} color={colors.primary} style={styles.basketIcon} />
          <View style={styles.itemInfo}>
            <Text style={[styles.itemName, { color: colors.text, fontFamily: typography.fontFamily.medium }]} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={[styles.totalAmount, { color: colors.primary, fontFamily: typography.fontFamily.bold }]}>
              {formatCurrency(Number(item.total))}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="clipboard-outline" size={80} color={colors.textMuted} />
        <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
          No Orders Found
        </Text>
        <Text style={[styles.emptyText, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
          {activeTab === "active"
            ? "You don't have any active orders right now."
            : "You haven't placed any orders in the past."}
        </Text>
        <TouchableOpacity
          style={[styles.shopBtn, { backgroundColor: colors.primary }]}
          onPress={() => navigation.navigate("MainTabs")}
        >
          <Text style={[styles.shopBtnText, { fontFamily: typography.fontFamily.bold }]}>
            Start Shopping
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Tabs */}
      <View style={[styles.tabBar, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "active" && { borderBottomColor: colors.primary }]}
          onPress={() => setActiveTab("active")}
        >
          <Text
            style={[
              styles.tabText,
              { fontFamily: typography.fontFamily.semibold },
              activeTab === "active" ? { color: colors.primary } : { color: colors.textMuted },
            ]}
          >
            Active
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === "past" && { borderBottomColor: colors.primary }]}
          onPress={() => setActiveTab("past")}
        >
          <Text
            style={[
              styles.tabText,
              { fontFamily: typography.fontFamily.semibold },
              activeTab === "past" ? { color: colors.primary } : { color: colors.textMuted },
            ]}
          >
            Past Orders
          </Text>
        </TouchableOpacity>
      </View>

      {/* List */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={(item) => item.id}
          renderItem={renderOrderItem}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={renderEmptyState}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} colors={[colors.primary]} />
          }
        />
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
  tabBar: {
    flexDirection: "row",
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabText: {
    fontSize: 14,
  },
  listContainer: {
    padding: 16,
    paddingBottom: 40,
    flexGrow: 1,
  },
  orderCard: {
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
  },
  orderId: {
    fontSize: 15,
  },
  orderDate: {
    fontSize: 12,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    letterSpacing: 0.5,
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  basketIcon: {
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
    marginRight: 8,
  },
  itemName: {
    fontSize: 14,
    marginBottom: 4,
  },
  totalAmount: {
    fontSize: 15,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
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
  shopBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  shopBtnText: {
    color: "#fff",
    fontSize: 14,
  },
});
