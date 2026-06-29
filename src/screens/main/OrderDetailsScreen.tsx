import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  Platform,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRoute, useNavigation, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { RootStackParamList } from "../../navigation/types";
import { useTheme } from "../../theme/useTheme";
import { api } from "../../services/api";
import { Order, OrderItem } from "../../types";
import { formatCurrency } from "../../utils";

type OrderDetailsRouteProp = RouteProp<RootStackParamList, "OrderDetails">;

export default function OrderDetailsScreen() {
  const { colors, typography } = useTheme();
  const route = useRoute<OrderDetailsRouteProp>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const { orderId } = route.params;

  // Cancel order modal state
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelLoading, setCancelLoading] = useState(false);

  // Review modal state
  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [selectedItemForReview, setSelectedItemForReview] = useState<OrderItem | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  // Fetch single order
  const { data: order, isLoading } = useQuery<Order>({
    queryKey: ["order", orderId],
    queryFn: async () => {
      const res = await api.get(`/orders/${orderId}`);
      return res.data.data;
    },
  });

  // Cancel Order Mutation
  const cancelOrderMutation = useMutation({
    mutationFn: async (reason: string) => {
      const res = await api.post(`/orders/${orderId}/cancel`, { reason });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      setCancelModalVisible(false);
      setCancelReason("");
      Alert.alert("Canceled", "Your order has been canceled successfully.");
    },
    onError: (err: any) => {
      Alert.alert("Error", err.response?.data?.message || "Failed to cancel order");
    },
    onSettled: () => {
      setCancelLoading(false);
    },
  });

  // Submit Review Mutation
  const submitReviewMutation = useMutation({
    mutationFn: async (payload: {
      productId: string;
      orderItemId?: string;
      rating: number;
      title: string;
      comment?: string;
    }) => {
      const res = await api.post("/reviews", payload);
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      Alert.alert("Success", "Thank you for reviewing the product!");
      setReviewModalVisible(false);
      resetReviewForm();
    },
    onError: (err: any) => {
      Alert.alert("Error", err.response?.data?.message || "Failed to submit review");
    },
    onSettled: () => {
      setSubmittingReview(false);
    },
  });

  const resetReviewForm = () => {
    setSelectedItemForReview(null);
    setRating(5);
    setReviewTitle("");
    setReviewComment("");
  };

  const handleCancelOrder = () => {
    if (!cancelReason.trim()) {
      Alert.alert("Required", "Please provide a reason for cancellation.");
      return;
    }
    setCancelLoading(true);
    cancelOrderMutation.mutate(cancelReason);
  };

  const handleOpenReviewModal = (item: OrderItem) => {
    setSelectedItemForReview(item);
    setReviewModalVisible(true);
  };

  const handleSubmitReview = () => {
    if (!selectedItemForReview) return;
    if (!reviewTitle.trim()) {
      Alert.alert("Required", "Please write a summary title for your review.");
      return;
    }
    setSubmittingReview(true);
    submitReviewMutation.mutate({
      productId: selectedItemForReview.productId,
      orderItemId: selectedItemForReview.id,
      rating,
      title: reviewTitle,
      comment: reviewComment || undefined,
    });
  };

  const getStatusColor = (status: Order["status"]) => {
    switch (status) {
      case "PENDING":
        return { bg: "#FFF9C4", text: "#F57F17" };
      case "CONFIRMED":
        return { bg: "#E3F2FD", text: "#0D47A1" };
      case "PROCESSING":
        return { bg: "#E8F5E9", text: "#1B5E20" };
      case "SHIPPED":
        return { bg: "#F3E5F5", text: "#4A148C" };
      case "OUT_FOR_DELIVERY":
        return { bg: "#E0F7FA", text: "#006064" };
      case "DELIVERED":
        return { bg: "#E8F5E9", text: "#2E7D32" };
      case "CANCELED":
        return { bg: "#FFEBEE", text: "#C62828" };
      case "REFUNDED":
        return { bg: "#EFEBE9", text: "#4E342E" };
      default:
        return { bg: "#ECEFF1", text: "#37474F" };
    }
  };

  if (isLoading || !order) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const statusStyle = getStatusColor(order.status);
  const isCancellable = order.status === "PENDING" || order.status === "CONFIRMED";
  const dateStr = new Date(order.createdAt).toLocaleString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Status card */}
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.statusRow}>
            <View>
              <Text style={[styles.orderIdText, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
                Order #{order.orderId || order.id.substring(0, 8).toUpperCase()}
              </Text>
              <Text style={[styles.orderDateText, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
                {dateStr}
              </Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
              <Text style={[styles.statusText, { color: statusStyle.text, fontFamily: typography.fontFamily.bold }]}>
                {order.status}
              </Text>
            </View>
          </View>

          {/* Action buttons */}
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.trackBtn, { borderColor: colors.primary }]}
              onPress={() => navigation.navigate("OrderTracking", { orderId: order.id })}
            >
              <Ionicons name="location" size={16} color={colors.primary} style={{ marginRight: 6 }} />
              <Text style={[styles.trackBtnText, { color: colors.primary, fontFamily: typography.fontFamily.bold }]}>
                Track Order
              </Text>
            </TouchableOpacity>

            {isCancellable && (
              <TouchableOpacity
                style={[styles.cancelBtn, { borderColor: colors.error }]}
                onPress={() => setCancelModalVisible(true)}
              >
                <Text style={[styles.cancelBtnText, { color: colors.error, fontFamily: typography.fontFamily.bold }]}>
                  Cancel Order
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Items List */}
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
            Order Items ({order.items?.length || 0})
          </Text>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          {order.items?.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <Image
                source={item.image || "https://placehold.co/100x100.png"}
                style={styles.itemImage}
                contentFit="cover"
              />
              <View style={styles.itemDetails}>
                <Text style={[styles.itemName, { color: colors.text, fontFamily: typography.fontFamily.semibold }]} numberOfLines={2}>
                  {item.name}
                </Text>
                {item.variantName && (
                  <Text style={[styles.itemVariant, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
                    Size/Color: {item.variantName}
                  </Text>
                )}
                <Text style={[styles.itemQty, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
                  Qty: {item.quantity} × {formatCurrency(Number(item.price))}
                </Text>
                <Text style={[styles.itemPrice, { color: colors.primary, fontFamily: typography.fontFamily.bold }]}>
                  {formatCurrency(Number(item.total))}
                </Text>
              </View>

              {/* Review writing section */}
              {order.status === "DELIVERED" && (
                <View style={styles.reviewCol}>
                  {item.reviewId ? (
                    <View style={styles.reviewedLabel}>
                      <Ionicons name="checkmark-circle" size={14} color={colors.primary} />
                      <Text style={[styles.reviewedText, { color: colors.primary, fontFamily: typography.fontFamily.medium }]}>
                        Reviewed
                      </Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[styles.writeReviewBtn, { backgroundColor: colors.primary }]}
                      onPress={() => handleOpenReviewModal(item)}
                    >
                      <Text style={[styles.writeReviewBtnText, { fontFamily: typography.fontFamily.semibold }]}>
                        Review
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          ))}
        </View>

        {/* Shipping Address */}
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
            Shipping Address
          </Text>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          {order.address ? (
            <View>
              <Text style={[styles.addressName, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
                {order.address.fullName}
              </Text>
              <Text style={[styles.addressText, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
                {order.address.street}, {order.address.city}, {order.address.state} - {order.address.pincode}
              </Text>
              <Text style={[styles.addressText, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
                Phone: {order.address.phone}
              </Text>
            </View>
          ) : (
            <Text style={{ color: colors.textMuted }}>No address linked.</Text>
          )}
        </View>

        {/* Pricing summary */}
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
            Payment Summary
          </Text>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>Subtotal</Text>
            <Text style={[styles.summaryVal, { color: colors.text, fontFamily: typography.fontFamily.medium }]}>{formatCurrency(Number(order.subtotal))}</Text>
          </View>
          {Number(order.discount) > 0 && (
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>Product Discount</Text>
              <Text style={[styles.summaryVal, { color: colors.error, fontFamily: typography.fontFamily.medium }]}>-{formatCurrency(Number(order.discount))}</Text>
            </View>
          )}
          {Number(order.couponDiscount) > 0 && (
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>Coupon Discount</Text>
              <Text style={[styles.summaryVal, { color: colors.error, fontFamily: typography.fontFamily.medium }]}>-{formatCurrency(Number(order.couponDiscount))}</Text>
            </View>
          )}
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>Tax / GST</Text>
            <Text style={[styles.summaryVal, { color: colors.text, fontFamily: typography.fontFamily.medium }]}>{formatCurrency(Number(order.gst))}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>Delivery Charge</Text>
            <Text style={[styles.summaryVal, { color: colors.text, fontFamily: typography.fontFamily.medium }]}>{formatCurrency(Number(order.deliveryCharge))}</Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.summaryRow}>
            <Text style={[styles.grandTotalLabel, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>Total Paid</Text>
            <Text style={[styles.grandTotalVal, { color: colors.primary, fontFamily: typography.fontFamily.bold }]}>{formatCurrency(Number(order.total))}</Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {/* Payment Details */}
          <View style={styles.paymentInfoCol}>
            <Text style={[styles.paymentLabel, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
              Method: <Text style={{ color: colors.text, fontFamily: typography.fontFamily.medium }}>{order.paymentMethod}</Text>
            </Text>
            <Text style={[styles.paymentLabel, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
              Status: <Text style={{ color: colors.text, fontFamily: typography.fontFamily.medium }}>{order.paymentStatus}</Text>
            </Text>
            {order.paymentId && (
              <Text style={[styles.paymentLabel, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
                Transaction ID: <Text style={{ color: colors.text, fontFamily: typography.fontFamily.medium }} numberOfLines={1}>{order.paymentId}</Text>
              </Text>
            )}
          </View>
        </View>

        {order.cancelReason && (
          <View style={[styles.card, { backgroundColor: "#FFEBEE" }]}>
            <Text style={[styles.sectionTitle, { color: "#C62828", fontFamily: typography.fontFamily.bold }]}>
              Cancellation Info
            </Text>
            <View style={[styles.divider, { backgroundColor: "#FFCDD2" }]} />
            <Text style={{ color: "#B71C1C", fontFamily: typography.fontFamily.regular }}>
              Reason: {order.cancelReason}
            </Text>
            {order.canceledAt && (
              <Text style={{ color: "#B71C1C", fontFamily: typography.fontFamily.regular, marginTop: 4, fontSize: 12 }}>
                Cancelled on {new Date(order.canceledAt).toLocaleDateString()}
              </Text>
            )}
          </View>
        )}
      </ScrollView>

      {/* Cancel Order Modal */}
      <Modal
        visible={cancelModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCancelModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
              Cancel Order
            </Text>
            <Text style={[styles.modalSubtitle, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
              Are you sure you want to cancel this order? Please state your reason below.
            </Text>
            
            <TextInput
              style={[styles.modalInput, { borderColor: colors.border, color: colors.text, fontFamily: typography.fontFamily.regular }]}
              placeholder="e.g., Changed my mind, bought something else"
              placeholderTextColor={colors.textMuted}
              value={cancelReason}
              onChangeText={setCancelReason}
              multiline
              numberOfLines={3}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtnCancel, { borderColor: colors.border }]}
                onPress={() => setCancelModalVisible(false)}
                disabled={cancelLoading}
              >
                <Text style={[styles.modalBtnCancelText, { color: colors.text, fontFamily: typography.fontFamily.medium }]}>
                  Close
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtnConfirm, { backgroundColor: colors.error }]}
                onPress={handleCancelOrder}
                disabled={cancelLoading}
              >
                {cancelLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={[styles.modalBtnConfirmText, { fontFamily: typography.fontFamily.bold }]}>
                    Cancel Order
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Review Writing Modal */}
      <Modal
        visible={reviewModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setReviewModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
              Submit Product Review
            </Text>
            <Text style={[styles.modalSubtitle, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
              Reviewing: {selectedItemForReview?.name}
            </Text>

            {/* Rating Stars Selection */}
            <View style={styles.starRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={star} onPress={() => setRating(star)}>
                  <Ionicons
                    name={star <= rating ? "star" : "star-outline"}
                    size={36}
                    color={star <= rating ? "#FFC107" : colors.textMuted}
                    style={{ marginHorizontal: 4 }}
                  />
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={[styles.modalInput, { borderColor: colors.border, color: colors.text, height: 48, fontFamily: typography.fontFamily.semibold }]}
              placeholder="Review Title (e.g., Excellent Quality!)"
              placeholderTextColor={colors.textMuted}
              value={reviewTitle}
              onChangeText={setReviewTitle}
            />

            <TextInput
              style={[styles.modalInput, { borderColor: colors.border, color: colors.text, height: 80, fontFamily: typography.fontFamily.regular }]}
              placeholder="Write your comment here..."
              placeholderTextColor={colors.textMuted}
              value={reviewComment}
              onChangeText={setReviewComment}
              multiline
              numberOfLines={3}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtnCancel, { borderColor: colors.border }]}
                onPress={() => setReviewModalVisible(false)}
                disabled={submittingReview}
              >
                <Text style={[styles.modalBtnCancelText, { color: colors.text, fontFamily: typography.fontFamily.medium }]}>
                  Discard
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtnConfirm, { backgroundColor: colors.primary }]}
                onPress={handleSubmitReview}
                disabled={submittingReview}
              >
                {submittingReview ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={[styles.modalBtnConfirmText, { fontFamily: typography.fontFamily.bold }]}>
                    Submit
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingBottom: 40,
  },
  card: {
    padding: 16,
    borderRadius: 14,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  orderIdText: {
    fontSize: 16,
  },
  orderDateText: {
    fontSize: 12,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    letterSpacing: 0.5,
  },
  headerActions: {
    flexDirection: "row",
    marginTop: 16,
    gap: 12,
  },
  trackBtn: {
    flex: 1,
    flexDirection: "row",
    paddingVertical: 10,
    borderWidth: 1.5,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  trackBtnText: {
    fontSize: 13,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelBtnText: {
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 15,
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },
  itemImage: {
    width: 64,
    height: 64,
    borderRadius: 8,
    marginRight: 12,
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontSize: 13,
    lineHeight: 18,
  },
  itemVariant: {
    fontSize: 11,
    marginTop: 2,
  },
  itemQty: {
    fontSize: 12,
    marginTop: 2,
  },
  itemPrice: {
    fontSize: 14,
    marginTop: 4,
  },
  reviewCol: {
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  writeReviewBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  writeReviewBtnText: {
    color: "#fff",
    fontSize: 11,
  },
  reviewedLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  reviewedText: {
    fontSize: 11,
  },
  addressName: {
    fontSize: 14,
    marginBottom: 4,
  },
  addressText: {
    fontSize: 13,
    lineHeight: 18,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  summaryLabel: {
    fontSize: 13,
  },
  summaryVal: {
    fontSize: 13,
  },
  grandTotalLabel: {
    fontSize: 15,
  },
  grandTotalVal: {
    fontSize: 18,
  },
  paymentInfoCol: {
    marginTop: 4,
    gap: 4,
  },
  paymentLabel: {
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    borderRadius: 16,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    marginBottom: 6,
  },
  modalSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    marginBottom: 20,
    textAlignVertical: "top",
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
  },
  modalBtnCancel: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderRadius: 10,
    alignItems: "center",
  },
  modalBtnCancelText: {
    fontSize: 14,
  },
  modalBtnConfirm: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  modalBtnConfirmText: {
    color: "#fff",
    fontSize: 14,
  },
  starRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginVertical: 16,
  },
});
