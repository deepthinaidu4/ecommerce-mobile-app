import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRoute, useNavigation, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { RootStackParamList } from "../../navigation/types";
import { useTheme } from "../../theme/useTheme";
import { api } from "../../services/api";
import { Order } from "../../types";
import { formatCurrency } from "../../utils";

type PaymentScreenRouteProp = RouteProp<RootStackParamList, "Payment">;

export default function PaymentScreen() {
  const { colors, typography } = useTheme();
  const route = useRoute<PaymentScreenRouteProp>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const { orderId } = route.params;

  const [mode, setMode] = useState<"dev" | "prod">("dev");
  const [processing, setProcessing] = useState(false);

  // Fetch order details to display summary
  const { data: order, isLoading } = useQuery<Order>({
    queryKey: ["order", orderId],
    queryFn: async () => {
      const res = await api.get(`/orders/${orderId}`);
      return res.data.data;
    },
  });

  // Verify payment mutation
  const verifyPaymentMutation = useMutation({
    mutationFn: async (payload: {
      paymentMethod: "RAZORPAY";
      razorpayPaymentId?: string;
      razorpayOrderId?: string;
      razorpaySignature?: string;
      devSuccess?: boolean;
    }) => {
      const res = await api.post(`/orders/${orderId}/payment`, payload);
      return res.data.data;
    },
    onSuccess: (updatedOrder) => {
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      setProcessing(false);
      Alert.alert("Payment Success", "Your payment was processed successfully!", [
        {
          text: "View Order Details",
          onPress: () => {
            navigation.replace("OrderDetails", { orderId });
          },
        },
      ]);
    },
    onError: (err: any) => {
      setProcessing(false);
      Alert.alert("Payment Failed", err.response?.data?.message || "Failed to process payment");
    },
  });

  const handleSimulatePayment = (success: boolean) => {
    setProcessing(true);
    if (success) {
      verifyPaymentMutation.mutate({
        paymentMethod: "RAZORPAY",
        devSuccess: true,
        razorpayPaymentId: `pay_mock_${Math.random().toString(36).substring(2, 12)}`,
        razorpayOrderId: order?.razorpayOrderId || `order_mock_${Math.random().toString(36).substring(2, 12)}`,
        razorpaySignature: "mock_signature_data_here",
      });
    } else {
      setProcessing(false);
      Alert.alert("Payment Canceled", "You simulated a canceled/failed transaction.");
    }
  };

  const handleProdPayment = () => {
    Alert.alert(
      "Razorpay SDK Setup",
      "Razorpay SDK is not loaded in this development sandbox. In production, this would invoke RazorpayCheckout.open(options). Please use Dev Mode to test the order lifecycle.",
      [{ text: "Switch to Dev Mode", onPress: () => setMode("dev") }]
    );
  };

  if (isLoading || !order) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header Info */}
      <View style={[styles.headerCard, { backgroundColor: colors.surface }]}>
        <Ionicons name="card" size={48} color={colors.primary} />
        <Text style={[styles.title, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
          Payment Gateway
        </Text>
        <Text style={[styles.subtitle, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
          Order Reference: {order.orderId || order.id.substring(0, 8).toUpperCase()}
        </Text>
        <Text style={[styles.amount, { color: colors.primary, fontFamily: typography.fontFamily.bold }]}>
          {formatCurrency(Number(order.total))}
        </Text>
      </View>

      {/* Mode Selector */}
      <View style={styles.modeContainer}>
        <TouchableOpacity
          style={[
            styles.modeButton,
            mode === "dev" ? { backgroundColor: colors.primary } : { backgroundColor: colors.surface },
          ]}
          onPress={() => setMode("dev")}
          disabled={processing}
        >
          <Text
            style={[
              styles.modeButtonText,
              { fontFamily: typography.fontFamily.medium },
              mode === "dev" ? { color: "#fff" } : { color: colors.text },
            ]}
          >
            Development Mode
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.modeButton,
            mode === "prod" ? { backgroundColor: colors.primary } : { backgroundColor: colors.surface },
          ]}
          onPress={() => setMode("prod")}
          disabled={processing}
        >
          <Text
            style={[
              styles.modeButtonText,
              { fontFamily: typography.fontFamily.medium },
              mode === "prod" ? { color: "#fff" } : { color: colors.text },
            ]}
          >
            Production SDK
          </Text>
        </TouchableOpacity>
      </View>

      {processing ? (
        <View style={styles.actionCard}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.processingText, { color: colors.text, fontFamily: typography.fontFamily.medium }]}>
            Processing payment transaction...
          </Text>
        </View>
      ) : mode === "dev" ? (
        <View style={[styles.actionCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
            Simulate Razorpay API
          </Text>
          <Text style={[styles.infoText, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
            This simulates receiving a success callback from Razorpay API. It will verify payment signature and update order status to confirmed.
          </Text>
          <TouchableOpacity
            style={[styles.successBtn, { backgroundColor: colors.primary }]}
            onPress={() => handleSimulatePayment(true)}
          >
            <Text style={[styles.btnText, { fontFamily: typography.fontFamily.bold }]}>
              Simulate Success
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.failBtn, { borderColor: colors.border }]}
            onPress={() => handleSimulatePayment(false)}
          >
            <Text style={[styles.failBtnText, { color: colors.error, fontFamily: typography.fontFamily.bold }]}>
              Simulate Cancel/Failure
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={[styles.actionCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
            Live Payment Checkout
          </Text>
          <Text style={[styles.infoText, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
            Production Razorpay integration will use the native Android/iOS SDK layer.
          </Text>
          <TouchableOpacity
            style={[styles.successBtn, { backgroundColor: colors.primary }]}
            onPress={handleProdPayment}
          >
            <Text style={[styles.btnText, { fontFamily: typography.fontFamily.bold }]}>
              Pay Now via Razorpay
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  headerCard: {
    padding: 24,
    borderRadius: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    marginTop: 12,
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  amount: {
    fontSize: 28,
    marginTop: 16,
  },
  modeContainer: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  modeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  modeButtonText: {
    fontSize: 14,
  },
  actionCard: {
    padding: 20,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 40,
  },
  sectionTitle: {
    fontSize: 16,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 20,
  },
  successBtn: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 12,
  },
  btnText: {
    color: "#fff",
    fontSize: 15,
  },
  failBtn: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
  },
  failBtnText: {
    fontSize: 15,
  },
  processingText: {
    marginTop: 16,
    textAlign: "center",
    fontSize: 14,
  },
});
