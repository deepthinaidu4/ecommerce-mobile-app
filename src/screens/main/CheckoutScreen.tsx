import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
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
import { Address, Cart } from "../../types";
import { formatCurrency } from "../../utils";

export default function CheckoutScreen() {
  const { colors, typography } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "RAZORPAY">("COD");
  const [notes, setNotes] = useState("");

  // Fetch addresses
  const { data: addresses, isLoading: loadingAddresses, refetch: refetchAddresses } = useQuery<Address[]>({
    queryKey: ["addresses"],
    queryFn: async () => {
      const res = await api.get("/addresses");
      return res.data.data;
    },
  });

  // Fetch cart to check if coupon is applied
  const { data: cart } = useQuery<Cart>({
    queryKey: ["cart"],
    queryFn: async () => {
      const res = await api.get("/cart");
      return res.data.data;
    },
  });

  // Set default address initially
  useEffect(() => {
    if (addresses && addresses.length > 0) {
      const defaultAddr = addresses.find((a) => a.isDefault);
      if (defaultAddr) {
        setSelectedAddressId(defaultAddr.id);
      } else {
        setSelectedAddressId(addresses[0].id);
      }
    }
  }, [addresses]);

  // Refetch addresses when screen is focused (e.g. after adding one)
  useFocusEffect(
    React.useCallback(() => {
      refetchAddresses();
    }, [refetchAddresses])
  );

  // Fetch Checkout Summary from backend using selected address & coupon
  const appliedCouponCode = cart?.items?.[0] ? undefined : undefined; // we'll read if coupon validation is needed, wait: how do we pass coupon?
  // We can let the user enter coupon or read it. Wait! Let's get the coupon from the cart or let them input it.
  // Actually, we can check if there's an active coupon applied on checkout summary. Let's see if the backend checkout-summary fetches automatically.
  // Let's pass the coupon code if we have stored it or let the user select.
  // Let's call the checkout summary.
  const { data: summary, isLoading: loadingSummary, error: summaryError } = useQuery({
    queryKey: ["checkout-summary", selectedAddressId],
    queryFn: async () => {
      const res = await api.post("/orders/checkout-summary", {
        addressId: selectedAddressId,
      });
      return res.data.data;
    },
    enabled: !!selectedAddressId,
  });

  // Place order mutation
  const placeOrderMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post("/orders", {
        addressId: selectedAddressId,
        paymentMethod,
        notes: notes || undefined,
      });
      return res.data.data;
    },
    onSuccess: (order: any) => {
      // Clear the local query cache for cart
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });

      if (paymentMethod === "COD") {
        Alert.alert("Success", "Your order has been placed successfully!");
        navigation.replace("OrderDetails", { orderId: order.id });
      } else {
        // Redirect to Payment Screen for Razorpay simulation/processing
        navigation.replace("Payment", { orderId: order.id });
      }
    },
    onError: (err: any) => {
      Alert.alert("Order Failed", err.response?.data?.message || "Failed to place order");
    },
  });

  const selectedAddress = addresses?.find((a) => a.id === selectedAddressId);

  const handlePlaceOrder = () => {
    if (!selectedAddressId) {
      Alert.alert("Error", "Please select a delivery address.");
      return;
    }
    placeOrderMutation.mutate();
  };

  if (loadingAddresses) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* Address Selection Section */}
        <View style={[styles.section, { backgroundColor: colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
              Shipping Address
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate("AddressList")}>
              <Text style={[styles.actionLink, { color: colors.primary, fontFamily: typography.fontFamily.medium }]}>
                {addresses && addresses.length > 0 ? "Change" : "Add New"}
              </Text>
            </TouchableOpacity>
          </View>

          {selectedAddress ? (
            <View style={styles.addressCard}>
              <View style={styles.addressHeader}>
                <Ionicons name="location-outline" size={18} color={colors.primary} />
                <Text style={[styles.addressLabel, { color: colors.text, fontFamily: typography.fontFamily.medium }]}>
                  {selectedAddress.label}
                </Text>
                {selectedAddress.isDefault && (
                  <View style={[styles.defaultBadge, { backgroundColor: colors.primaryLight }]}>
                    <Text style={[styles.defaultBadgeText, { color: colors.primaryDark }]}>Default</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.addressText, { color: colors.text }]}>{selectedAddress.fullName}</Text>
              <Text style={[styles.addressText, { color: colors.textSecondary }]}>
                {selectedAddress.street}, {selectedAddress.city}, {selectedAddress.state} - {selectedAddress.pincode}
              </Text>
              <Text style={[styles.addressText, { color: colors.textSecondary }]}>Phone: {selectedAddress.phone}</Text>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.emptyAddressBtn, { borderColor: colors.border }]}
              onPress={() => navigation.navigate("AddEditAddress", {})}
            >
              <Ionicons name="add-circle-outline" size={24} color={colors.primary} />
              <Text style={[styles.emptyAddressText, { color: colors.textSecondary }]}>Add Shipping Address</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Payment Method Section */}
        <View style={[styles.section, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 16, fontFamily: typography.fontFamily.bold }]}>
            Payment Method
          </Text>

          <TouchableOpacity
            style={[
              styles.paymentOption,
              {
                borderColor: paymentMethod === "COD" ? colors.primary : colors.border,
                backgroundColor: paymentMethod === "COD" ? colors.primaryLight : "transparent",
              },
            ]}
            onPress={() => setPaymentMethod("COD")}
          >
            <Ionicons
              name={paymentMethod === "COD" ? "radio-button-on" : "radio-button-off"}
              size={20}
              color={paymentMethod === "COD" ? colors.primary : colors.textMuted}
            />
            <View style={styles.paymentInfo}>
              <Text style={[styles.paymentTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
                Cash on Delivery (COD)
              </Text>
              <Text style={[styles.paymentDesc, { color: colors.textSecondary }]}>Pay with cash upon delivery</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.paymentOption,
              {
                borderColor: paymentMethod === "RAZORPAY" ? colors.primary : colors.border,
                backgroundColor: paymentMethod === "RAZORPAY" ? colors.primaryLight : "transparent",
                marginTop: 12,
              },
            ]}
            onPress={() => setPaymentMethod("RAZORPAY")}
          >
            <Ionicons
              name={paymentMethod === "RAZORPAY" ? "radio-button-on" : "radio-button-off"}
              size={20}
              color={paymentMethod === "RAZORPAY" ? colors.primary : colors.textMuted}
            />
            <View style={styles.paymentInfo}>
              <Text style={[styles.paymentTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
                Online Payment (Razorpay)
              </Text>
              <Text style={[styles.paymentDesc, { color: colors.textSecondary }]}>Pay securely using Cards, UPI, or NetBanking</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Checkout Summary Section */}
        {selectedAddressId && (
          <View style={[styles.section, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 16, fontFamily: typography.fontFamily.bold }]}>
              Order Summary
            </Text>

            {loadingSummary ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : summary ? (
              <View style={styles.summaryDetails}>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Subtotal</Text>
                  <Text style={[styles.summaryValue, { color: colors.text }]}>{formatCurrency(summary.subtotal)}</Text>
                </View>
                {parseFloat(summary.discount) > 0 && (
                  <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Offer Discount</Text>
                    <Text style={[styles.summaryValue, { color: colors.error }]}>-{formatCurrency(summary.discount)}</Text>
                  </View>
                )}
                {parseFloat(summary.couponDiscount) > 0 && (
                  <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Coupon Discount</Text>
                    <Text style={[styles.summaryValue, { color: colors.error }]}>-{formatCurrency(summary.couponDiscount)}</Text>
                  </View>
                )}
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>GST</Text>
                  <Text style={[styles.summaryValue, { color: colors.text }]}>{formatCurrency(summary.gst)}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Delivery Charges</Text>
                  <Text style={[styles.summaryValue, { color: colors.text }]}>
                    {parseFloat(summary.deliveryCharge) === 0 ? "FREE" : formatCurrency(summary.deliveryCharge)}
                  </Text>
                </View>
                <View style={[styles.totalRow, { borderTopColor: colors.border }]}>
                  <Text style={[styles.totalLabel, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>Order Total</Text>
                  <Text style={[styles.totalValue, { color: colors.primary, fontFamily: typography.fontFamily.bold }]}>
                    {formatCurrency(summary.total)}
                  </Text>
                </View>
              </View>
            ) : (
              <Text style={{ color: colors.error }}>Failed to calculate summary</Text>
            )}
          </View>
        )}
      </ScrollView>

      {/* Place Order Bar */}
      {selectedAddressId && (
        <View style={[styles.checkoutBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <View>
            <Text style={[styles.barLabel, { color: colors.textSecondary }]}>To Pay</Text>
            <Text style={[styles.barPrice, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
              {summary ? formatCurrency(summary.total) : "₹0.00"}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.checkoutBtn, { backgroundColor: colors.primary }]}
            onPress={handlePlaceOrder}
            disabled={placeOrderMutation.isPending}
          >
            {placeOrderMutation.isPending ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={[styles.checkoutBtnText, { fontFamily: typography.fontFamily.bold }]}>
                {paymentMethod === "COD" ? "Place COD Order" : "Pay & Place Order"}
              </Text>
            )}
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
  scrollContent: {
    padding: 16,
  },
  section: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
  },
  actionLink: {
    fontSize: 13,
  },
  addressCard: {
    padding: 4,
  },
  addressHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  addressLabel: {
    fontSize: 14,
    marginLeft: 6,
    marginRight: 8,
  },
  defaultBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  defaultBadgeText: {
    fontSize: 9,
    fontWeight: "bold",
  },
  addressText: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  emptyAddressBtn: {
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderRadius: 8,
    height: 100,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyAddressText: {
    fontSize: 14,
    marginTop: 8,
  },
  paymentOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  paymentInfo: {
    marginLeft: 12,
  },
  paymentTitle: {
    fontSize: 14,
  },
  paymentDesc: {
    fontSize: 12,
    marginTop: 2,
  },
  summaryDetails: {
    padding: 4,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  summaryLabel: {
    fontSize: 13,
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: "500",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  totalLabel: {
    fontSize: 15,
  },
  totalValue: {
    fontSize: 16,
  },
  checkoutBar: {
    height: 72,
    flexDirection: "row",
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
  },
  barLabel: {
    fontSize: 11,
  },
  barPrice: {
    fontSize: 18,
  },
  checkoutBtn: {
    height: 44,
    paddingHorizontal: 24,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  checkoutBtnText: {
    color: "#ffffff",
    fontSize: 14,
  },
});
