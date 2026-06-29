import React from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { RootStackParamList } from "../../navigation/types";
import { useTheme } from "../../theme/useTheme";
import { api } from "../../services/api";
import { Order } from "../../types";

type OrderTrackingRouteProp = RouteProp<RootStackParamList, "OrderTracking">;

interface StatusMilestone {
  key: string;
  title: string;
  description: string;
  icon: string;
}

export default function OrderTrackingScreen() {
  const { colors, typography } = useTheme();
  const route = useRoute<OrderTrackingRouteProp>();
  const { orderId } = route.params;

  // Fetch order details
  const { data: order, isLoading } = useQuery<Order>({
    queryKey: ["order", orderId],
    queryFn: async () => {
      const res = await api.get(`/orders/${orderId}`);
      return res.data.data;
    },
  });

  const getMilestones = (status: Order["status"]): StatusMilestone[] => {
    const defaultMilestones = [
      {
        key: "PENDING",
        title: "Order Placed",
        description: "Your order has been received and is awaiting payment/confirmation.",
        icon: "receipt-outline",
      },
      {
        key: "CONFIRMED",
        title: "Order Confirmed",
        description: "Seller has confirmed your order. Preparing for packing.",
        icon: "checkmark-circle-outline",
      },
      {
        key: "PROCESSING",
        title: "Processing",
        description: "Your items are being packaged and prepared at our warehouse.",
        icon: "cube-outline",
      },
      {
        key: "SHIPPED",
        title: "Shipped",
        description: "Your package has been handed over to our delivery partner.",
        icon: "airplane-outline",
      },
      {
        key: "OUT_FOR_DELIVERY",
        title: "Out for Delivery",
        description: "Our courier agent is on the way to deliver your order today.",
        icon: "bicycle-outline",
      },
      {
        key: "DELIVERED",
        title: "Delivered",
        description: "Order has been safely delivered to your address. Enjoy!",
        icon: "home-outline",
      },
    ];

    if (status === "CANCELED") {
      // Replace final delivery with Canceled
      return [
        ...defaultMilestones.slice(0, 3), // Show Placed, Confirmed, Processing
        {
          key: "CANCELED",
          title: "Canceled",
          description: order?.cancelReason || "This order was canceled.",
          icon: "close-circle-outline",
        },
      ];
    }

    if (status === "REFUNDED") {
      return [
        ...defaultMilestones.slice(0, 3),
        {
          key: "REFUNDED",
          title: "Refunded",
          description: "Your payment has been successfully refunded to your source account.",
          icon: "cash-outline",
        },
      ];
    }

    return defaultMilestones;
  };

  if (isLoading || !order) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const milestones = getMilestones(order.status);

  // Helper to determine step state:
  // - completed: this step's status timestamp exists in trackingHistory OR its index is less than the current status's index
  // - active: this step's status matches the order's current status
  // - pending: otherwise
  const getStepState = (milestoneKey: string) => {
    const history = order.trackingHistory || [];
    
    // Find exact step in history
    const historyStep = history.find((h) => h.status === milestoneKey);
    if (historyStep) {
      if (order.status === milestoneKey) {
        return { isCompleted: true, isActive: true, timestamp: historyStep.timestamp, message: historyStep.message };
      }
      return { isCompleted: true, isActive: false, timestamp: historyStep.timestamp, message: historyStep.message };
    }

    // Fallback status index mapping
    const statusOrder = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELED", "REFUNDED"];
    const currentStatusIdx = statusOrder.indexOf(order.status);
    const milestoneIdx = statusOrder.indexOf(milestoneKey);

    if (milestoneIdx !== -1 && currentStatusIdx !== -1) {
      if (milestoneIdx < currentStatusIdx) {
        return { isCompleted: true, isActive: false, timestamp: null, message: null };
      } else if (milestoneIdx === currentStatusIdx) {
        return { isCompleted: true, isActive: true, timestamp: order.updatedAt, message: null };
      }
    }

    return { isCompleted: false, isActive: false, timestamp: null, message: null };
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.scrollContent}>
      {/* Top Header Card */}
      <View style={[styles.headerCard, { backgroundColor: colors.surface }]}>
        <Text style={[styles.orderLabel, { color: colors.textMuted, fontFamily: typography.fontFamily.medium }]}>
          ORDER NUMBER
        </Text>
        <Text style={[styles.orderId, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
          #{order.orderId || order.id.substring(0, 8).toUpperCase()}
        </Text>
        
        <View style={styles.headerDetails}>
          <View style={styles.detailCol}>
            <Text style={[styles.detailLabel, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
              Estimated Delivery
            </Text>
            <Text style={[styles.detailVal, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
              {order.status === "DELIVERED"
                ? "Delivered Successfully"
                : order.status === "CANCELED"
                ? "Canceled"
                : "2-3 Business Days"}
            </Text>
          </View>
          <View style={[styles.verticalDivider, { backgroundColor: colors.border }]} />
          <View style={styles.detailCol}>
            <Text style={[styles.detailLabel, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
              Carrier / Method
            </Text>
            <Text style={[styles.detailVal, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
              {order.paymentMethod}
            </Text>
          </View>
        </View>
      </View>

      {/* Vertical Timeline Card */}
      <View style={[styles.timelineCard, { backgroundColor: colors.surface }]}>
        <Text style={[styles.cardTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
          Delivery Progress
        </Text>

        <View style={styles.timelineContainer}>
          {milestones.map((milestone, index) => {
            const { isCompleted, isActive, timestamp, message } = getStepState(milestone.key);
            const isLast = index === milestones.length - 1;
            const dateStr = timestamp
              ? new Date(timestamp).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "";

            return (
              <View key={milestone.key} style={styles.timelineRow}>
                {/* Visual Connector Column */}
                <View style={styles.lineCol}>
                  <View
                    style={[
                      styles.circle,
                      isCompleted
                        ? { backgroundColor: colors.primary, borderColor: colors.primary }
                        : { backgroundColor: colors.surface, borderColor: colors.border },
                      isActive && styles.activeCircle,
                    ]}
                  >
                    {isCompleted ? (
                      <Ionicons name="checkmark" size={14} color="#fff" />
                    ) : (
                      <View style={[styles.innerDot, { backgroundColor: colors.border }]} />
                    )}
                  </View>
                  {!isLast && (
                    <View
                      style={[
                        styles.connectorLine,
                        { backgroundColor: isCompleted ? colors.primary : colors.border },
                      ]}
                    />
                  )}
                </View>

                {/* Content Column */}
                <View style={styles.contentCol}>
                  <View style={styles.titleRow}>
                    <Text
                      style={[
                        styles.milestoneTitle,
                        { fontFamily: typography.fontFamily.bold },
                        isCompleted ? { color: colors.text } : { color: colors.textMuted },
                        isActive && { color: colors.primary },
                      ]}
                    >
                      {milestone.title}
                    </Text>
                    {dateStr ? (
                      <Text style={[styles.timestamp, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
                        {dateStr}
                      </Text>
                    ) : null}
                  </View>
                  <Text
                    style={[
                      styles.milestoneDesc,
                      { fontFamily: typography.fontFamily.regular },
                      isCompleted ? { color: colors.textMuted } : { color: colors.textMuted + "80" },
                    ]}
                  >
                    {message || milestone.description}
                  </Text>
                </View>
              </View>
            );
          })}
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
    padding: 16,
    paddingBottom: 40,
  },
  headerCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  orderLabel: {
    fontSize: 11,
    letterSpacing: 1.5,
  },
  orderId: {
    fontSize: 20,
    marginTop: 4,
    marginBottom: 20,
  },
  headerDetails: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
    paddingTop: 16,
    width: "100%",
  },
  detailCol: {
    flex: 1,
    alignItems: "center",
  },
  detailLabel: {
    fontSize: 11,
    marginBottom: 4,
  },
  detailVal: {
    fontSize: 14,
  },
  verticalDivider: {
    width: 1,
    height: "100%",
  },
  timelineCard: {
    padding: 20,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    marginBottom: 24,
  },
  timelineContainer: {
    paddingLeft: 4,
  },
  timelineRow: {
    flexDirection: "row",
    minHeight: 80,
  },
  lineCol: {
    alignItems: "center",
    width: 28,
  },
  circle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 2,
  },
  activeCircle: {
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 4,
  },
  innerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  connectorLine: {
    width: 2,
    flex: 1,
    marginVertical: -2,
    zIndex: 1,
  },
  contentCol: {
    flex: 1,
    paddingLeft: 16,
    paddingBottom: 24,
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 4,
  },
  milestoneTitle: {
    fontSize: 14,
  },
  timestamp: {
    fontSize: 11,
  },
  milestoneDesc: {
    fontSize: 12,
    lineHeight: 16,
  },
});
