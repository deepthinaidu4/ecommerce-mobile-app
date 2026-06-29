import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { RootStackParamList } from "../../navigation/types";
import { useTheme } from "../../theme/useTheme";
import { api } from "../../services/api";
import { Cart, CartItem, Setting } from "../../types";
import { formatCurrency } from "../../utils";

export default function CartScreen() {
  const { colors, typography } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  // Fetch cart
  const { data: cart, isLoading: loadingCart } = useQuery<Cart>({
    queryKey: ["cart"],
    queryFn: async () => {
      const res = await api.get("/cart");
      return res.data.data;
    },
  });

  // Fetch settings for delivery and GST
  const { data: storeSettings } = useQuery<Setting>({
    queryKey: ["public-settings"],
    queryFn: async () => {
      const res = await api.get("/settings");
      return res.data.data;
    },
  });

  // Mutation to update item quantity
  const updateQtyMutation = useMutation({
    mutationFn: async (payload: { itemId: string; quantity: number }) => {
      if (payload.quantity <= 0) {
        const res = await api.delete(`/cart/items/${payload.itemId}`);
        return res.data.data;
      }
      const res = await api.put(`/cart/items/${payload.itemId}`, { quantity: payload.quantity });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: (err: any) => {
      Alert.alert("Error", err.response?.data?.message || "Failed to update quantity");
    },
  });

  // Mutation to remove item
  const removeItemMutation = useMutation({
    mutationFn: async (itemId: string) => {
      const res = await api.delete(`/cart/items/${itemId}`);
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      Alert.alert("Success", "Item removed from cart.");
    },
    onError: (err: any) => {
      Alert.alert("Error", err.response?.data?.message || "Failed to remove item");
    },
  });

  // Validate coupon
  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);

    try {
      const amount = subtotal;
      const response = await api.post("/coupons/validate", {
        code: couponCode.trim().toUpperCase(),
        orderAmount: amount,
      });

      if (response.data.success) {
        setAppliedCoupon(response.data.data);
        Alert.alert("Coupon Applied", `Coupon ${couponCode.trim().toUpperCase()} applied successfully!`);
      }
    } catch (err: any) {
      setAppliedCoupon(null);
      Alert.alert("Invalid Coupon", err.response?.data?.message || "Coupon is not valid or minimum amount not met");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
  };

  const cartItems = cart?.items || [];

  // Calculate pricing breakdown
  const subtotal = cartItems.reduce((acc, item) => {
    const price = item.variant
      ? parseFloat(item.variant.price as string)
      : item.product.salePrice
      ? parseFloat(item.product.salePrice as string)
      : parseFloat(item.product.basePrice as string);
    return acc + price * item.quantity;
  }, 0);

  // Calculate coupon discount
  let couponDiscount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discountType === "PERCENTAGE") {
      const pct = parseFloat(appliedCoupon.discountValue);
      couponDiscount = subtotal * (pct / 100);
      if (appliedCoupon.maxDiscountAmount && couponDiscount > parseFloat(appliedCoupon.maxDiscountAmount)) {
        couponDiscount = parseFloat(appliedCoupon.maxDiscountAmount);
      }
    } else {
      couponDiscount = parseFloat(appliedCoupon.discountValue);
    }
  }

  // Calculate shipping charges
  const deliveryCharge = storeSettings ? parseFloat(storeSettings.deliveryCharge as string) : 0;
  const freeAbove = storeSettings?.freeDeliveryAbove ? parseFloat(storeSettings.freeDeliveryAbove as string) : 0;
  const shipping = subtotal > 0 && (freeAbove && subtotal >= freeAbove) ? 0 : deliveryCharge;

  // Calculate GST
  const gstPct = storeSettings ? parseFloat(storeSettings.gstPercentage as string) : 0;
  const gst = (subtotal - couponDiscount) * (gstPct / 100);

  // Total
  const total = subtotal - couponDiscount + shipping + gst;

  if (loadingCart) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const renderItem = ({ item }: { item: CartItem }) => {
    const primaryImg = item.product.images?.find((i) => i.isPrimary) || item.product.images?.[0];
    const itemPrice = item.variant
      ? parseFloat(item.variant.price as string)
      : item.product.salePrice
      ? parseFloat(item.product.salePrice as string)
      : parseFloat(item.product.basePrice as string);

    return (
      <View style={[styles.itemCard, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Image source={{ uri: primaryImg?.url }} style={styles.itemImage} contentFit="cover" />
        <View style={styles.itemDetails}>
          <Text style={[styles.itemName, { color: colors.text, fontFamily: typography.fontFamily.bold }]} numberOfLines={1}>
            {item.product.name}
          </Text>
          {item.variant && (
            <Text style={[styles.itemVariant, { color: colors.textSecondary }]}>
              {item.variant.color && `Color: ${item.variant.color}`}
              {item.variant.size && ` | Size: ${item.variant.size}`}
            </Text>
          )}
          <Text style={[styles.itemPrice, { color: colors.primary }]}>{formatCurrency(itemPrice)}</Text>
          
          <View style={styles.qtyContainer}>
            <TouchableOpacity
              onPress={() => updateQtyMutation.mutate({ itemId: item.id, quantity: item.quantity - 1 })}
              style={[styles.qtyBtn, { borderColor: colors.border }]}
            >
              <Ionicons name="remove" size={14} color={colors.text} />
            </TouchableOpacity>
            <Text style={[styles.qtyText, { color: colors.text }]}>{item.quantity}</Text>
            <TouchableOpacity
              onPress={() => updateQtyMutation.mutate({ itemId: item.id, quantity: item.quantity + 1 })}
              style={[styles.qtyBtn, { borderColor: colors.border }]}
            >
              <Ionicons name="add" size={14} color={colors.text} />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity onPress={() => removeItemMutation.mutate(item.id)} style={styles.deleteBtn}>
          <Ionicons name="trash-outline" size={18} color={colors.error} />
        </TouchableOpacity>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="cart-outline" size={80} color={colors.textMuted} />
      <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
        Your Cart is Empty
      </Text>
      <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
        Looks like you haven't added anything to your cart yet.
      </Text>
      <TouchableOpacity
        style={[styles.shopBtn, { backgroundColor: colors.primary }]}
        onPress={() => {
          navigation.navigate("MainTabs");
          // @ts-ignore
          navigation.navigate("HomeTab");
        }}
      >
        <Text style={[styles.shopBtnText, { fontFamily: typography.fontFamily.bold }]}>Shop Now</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
          Shopping Cart
        </Text>
      </View>

      {cartItems.length > 0 ? (
        <>
          <FlatList
            data={cartItems}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            ListFooterComponent={
              <View style={styles.summaryContainer}>
                {/* Coupon Code section */}
                <View style={[styles.couponSection, { borderColor: colors.border }]}>
                  <TextInput
                    style={[styles.couponInput, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border }]}
                    placeholder="ENTER COUPON CODE"
                    placeholderTextColor={colors.textMuted}
                    value={couponCode}
                    onChangeText={setCouponCode}
                    autoCapitalize="characters"
                    editable={!appliedCoupon}
                  />
                  {appliedCoupon ? (
                    <TouchableOpacity style={[styles.couponBtn, { backgroundColor: colors.error }]} onPress={handleRemoveCoupon}>
                      <Text style={styles.couponBtnText}>Remove</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity style={[styles.couponBtn, { backgroundColor: colors.primary }]} onPress={handleApplyCoupon} disabled={couponLoading}>
                      {couponLoading ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <Text style={styles.couponBtnText}>Apply</Text>
                      )}
                    </TouchableOpacity>
                  )}
                </View>

                {/* Price Breakdown */}
                <View style={[styles.priceBreakdown, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.breakdownRow}>
                    <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>Subtotal</Text>
                    <Text style={[styles.breakdownValue, { color: colors.text }]}>{formatCurrency(subtotal)}</Text>
                  </View>
                  {couponDiscount > 0 && (
                    <View style={styles.breakdownRow}>
                      <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>Coupon Discount</Text>
                      <Text style={[styles.breakdownValue, { color: colors.error }]}>-{formatCurrency(couponDiscount)}</Text>
                    </View>
                  )}
                  <View style={styles.breakdownRow}>
                    <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>GST ({gstPct}%)</Text>
                    <Text style={[styles.breakdownValue, { color: colors.text }]}>{formatCurrency(gst)}</Text>
                  </View>
                  <View style={styles.breakdownRow}>
                    <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>Shipping</Text>
                    <Text style={[styles.breakdownValue, { color: colors.text }]}>
                      {shipping === 0 ? "FREE" : formatCurrency(shipping)}
                    </Text>
                  </View>
                  <View style={[styles.totalRow, { borderTopColor: colors.border }]}>
                    <Text style={[styles.totalLabel, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>Total</Text>
                    <Text style={[styles.totalValue, { color: colors.primary, fontFamily: typography.fontFamily.bold }]}>
                      {formatCurrency(total)}
                    </Text>
                  </View>
                </View>
              </View>
            }
          />

          {/* Checkout Button */}
          <View style={[styles.checkoutBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
            <View>
              <Text style={[styles.barLabel, { color: colors.textSecondary }]}>Total Price</Text>
              <Text style={[styles.barPrice, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
                {formatCurrency(total)}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.checkoutBtn, { backgroundColor: colors.primary }]}
              onPress={() => navigation.navigate("Checkout")}
            >
              <Text style={[styles.checkoutBtnText, { fontFamily: typography.fontFamily.bold }]}>Proceed to Checkout</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        renderEmptyState()
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    height: 60,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 20,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  list: {
    padding: 16,
  },
  itemCard: {
    flexDirection: "row",
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  itemImage: {
    width: 70,
    height: 70,
    borderRadius: 8,
  },
  itemDetails: {
    flex: 1,
    marginLeft: 12,
  },
  itemName: {
    fontSize: 14,
    marginBottom: 2,
  },
  itemVariant: {
    fontSize: 11,
    marginBottom: 4,
  },
  itemPrice: {
    fontSize: 13,
    fontWeight: "bold",
    marginBottom: 6,
  },
  qtyContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  qtyBtn: {
    width: 24,
    height: 24,
    borderWidth: 1,
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  qtyText: {
    fontSize: 13,
    marginHorizontal: 10,
    fontWeight: "600",
  },
  deleteBtn: {
    padding: 8,
  },
  couponSection: {
    flexDirection: "row",
    marginTop: 8,
    marginBottom: 16,
  },
  couponInput: {
    flex: 1,
    height: 48,
    borderWidth: 1.5,
    borderTopLeftRadius: 10,
    borderBottomLeftRadius: 10,
    paddingHorizontal: 16,
    fontSize: 14,
  },
  couponBtn: {
    width: 80,
    height: 48,
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  couponBtnText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "bold",
  },
  summaryContainer: {
    marginTop: 8,
    paddingBottom: 24,
  },
  priceBreakdown: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  breakdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  breakdownLabel: {
    fontSize: 13,
  },
  breakdownValue: {
    fontSize: 13,
    fontWeight: "500",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 12,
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
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 20,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },
  shopBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  shopBtnText: {
    color: "#ffffff",
    fontSize: 14,
  },
});
