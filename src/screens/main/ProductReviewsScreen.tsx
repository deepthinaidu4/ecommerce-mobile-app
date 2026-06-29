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
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRoute, useNavigation, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { RootStackParamList } from "../../navigation/types";
import { useTheme } from "../../theme/useTheme";
import { api } from "../../services/api";
import { Review } from "../../types";

type ProductReviewsRouteProp = RouteProp<RootStackParamList, "ProductReviews">;

export default function ProductReviewsScreen() {
  const { colors, typography } = useTheme();
  const route = useRoute<ProductReviewsRouteProp>();
  const queryClient = useQueryClient();
  const { productId } = route.params;

  const [page, setPage] = useState(1);

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["product-reviews", productId, page],
    queryFn: async () => {
      const res = await api.get(`/reviews/product/${productId}`);
      return {
        reviews: res.data.data,
        hasMore: false,
      };
    },
  });

  const submitReviewMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post("/reviews", {
        productId,
        rating: 5,
        title: "Great product",
        comment: undefined,
      });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-reviews", productId] });
      queryClient.invalidateQueries({ queryKey: ["product-rating-stats", productId] });
    },
  });

  const renderReviewItem = ({ item }: { item: Review }) => {
    return (
      <View style={[styles.reviewCard, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={styles.reviewHeader}>
          <View style={styles.userInfo}>
            {item.user?.avatar ? (
              <Image source={{ uri: item.user.avatar }} style={styles.userAvatar} contentFit="cover" />
            ) : (
              <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primary + "20" }]}>
                <Ionicons name="person" size={20} color={colors.primary} />
              </View>
            )}
            <View style={styles.userNameContainer}>
              <Text style={[styles.userName, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
                {item.user?.firstName} {item.user?.lastName}
              </Text>
              <View style={styles.ratingRow}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Ionicons
                    key={s}
                    name={s <= item.rating ? "star" : "star-outline"}
                    size={14}
                    color={colors.accent}
                  />
                ))}
              </View>
            </View>
          </View>
          {item.isVerified && (
            <View style={[styles.verifiedBadge, { backgroundColor: colors.success + "20" }]}>
              <Ionicons name="checkmark-circle" size={14} color={colors.success} />
              <Text style={[styles.verifiedText, { color: colors.success }]}>Verified</Text>
            </View>
          )}
        </View>
        <Text style={[styles.reviewTitle, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
          {item.title}
        </Text>
        {item.comment && (
          <Text style={[styles.reviewComment, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
            {item.comment}
          </Text>
        )}
        <Text style={[styles.reviewDate, { color: colors.textMuted }]}>
          {new Date(item.createdAt).toLocaleDateString()}
        </Text>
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
          data={data?.reviews}
          keyExtractor={(item) => item.id}
          renderItem={renderReviewItem}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} colors={[colors.primary]} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="chatbubble-outline" size={64} color={colors.textMuted} />
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>No reviews yet</Text>
            </View>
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
  listContent: {
    padding: 16,
  },
  reviewCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  reviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 10,
  },
  avatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  userNameContainer: {
    flex: 1,
  },
  userName: {
    fontSize: 14,
  },
  ratingRow: {
    flexDirection: "row",
    marginTop: 4,
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  verifiedText: {
    fontSize: 10,
    marginLeft: 4,
  },
  reviewTitle: {
    fontSize: 14,
    marginBottom: 6,
  },
  reviewComment: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 8,
  },
  reviewDate: {
    fontSize: 11,
    alignSelf: "flex-end",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 14,
    marginTop: 12,
  },
});