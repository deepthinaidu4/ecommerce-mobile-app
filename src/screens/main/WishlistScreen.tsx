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
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { RootStackParamList } from "../../navigation/types";
import { useTheme } from "../../theme/useTheme";
import { api } from "../../services/api";
import { Product } from "../../types";
import { formatCurrency } from "../../utils";

export default function WishlistScreen() {
  const { colors, typography } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();

  // Fetch wishlist
  const { data: wishlist, isLoading } = useQuery({
    queryKey: ["wishlist"],
    queryFn: async () => {
      const res = await api.get("/wishlist");
      return res.data.data;
    },
  });

  // Mutation to toggle (remove) wishlist
  const removeFromWishlistMutation = useMutation({
    mutationFn: async (productId: string) => {
      const res = await api.post("/wishlist/toggle", { productId });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
    },
    onError: (err: any) => {
      Alert.alert("Error", err.response?.data?.message || "Failed to remove item");
    },
  });

  // Mutation to add item to cart
  const addToCartMutation = useMutation({
    mutationFn: async (productId: string) => {
      const res = await api.post("/cart/items", {
        productId,
        variantId: null,
        quantity: 1,
      });
      return res.data.data;
    },
    onSuccess: () => {
      Alert.alert("Success", "Product added to cart!");
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: (err: any) => {
      Alert.alert("Error", err.response?.data?.message || "Failed to add to cart");
    },
  });

  if (isLoading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const wishlistItems = wishlist?.items || [];

  const renderItem = ({ item }: { item: any }) => {
    const product: Product = item.product;
    if (!product) return null;

    const primaryImg = product.images?.find((i) => i.isPrimary) || product.images?.[0];
    const currentPrice = product.salePrice || product.basePrice;

    return (
      <TouchableOpacity
        style={[styles.card, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}
        onPress={() => navigation.navigate("ProductDetails", { productId: product.id })}
      >
        <Image source={{ uri: primaryImg?.url }} style={styles.image} contentFit="cover" />
        <View style={styles.details}>
          <Text style={[styles.brand, { color: colors.textMuted }]}>{product.brand?.name || "Premium"}</Text>
          <Text style={[styles.name, { color: colors.text, fontFamily: typography.fontFamily.bold }]} numberOfLines={1}>
            {product.name}
          </Text>
          <Text style={[styles.price, { color: colors.primary }]}>{formatCurrency(currentPrice)}</Text>
          <TouchableOpacity
            style={[styles.addToCartBtn, { backgroundColor: colors.primaryLight }]}
            onPress={() => addToCartMutation.mutate(product.id)}
          >
            <Ionicons name="cart-outline" size={14} color={colors.primaryDark} />
            <Text style={[styles.addToCartText, { color: colors.primaryDark, fontFamily: typography.fontFamily.medium }]}>
              Add to Cart
            </Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={styles.removeBtn}
          onPress={() => removeFromWishlistMutation.mutate(product.id)}
        >
          <Ionicons name="trash-outline" size={20} color={colors.error} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="heart-dislike-outline" size={80} color={colors.textMuted} />
      <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
        Your Wishlist is Empty
      </Text>
      <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
        Explore products and tap the heart icon to save your favorites here.
      </Text>
      <TouchableOpacity
        style={[styles.shopBtn, { backgroundColor: colors.primary }]}
        onPress={() => {
          navigation.navigate("MainTabs");
          // @ts-ignore
          navigation.navigate("HomeTab");
        }}
      >
        <Text style={[styles.shopBtnText, { fontFamily: typography.fontFamily.bold }]}>Start Shopping</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Custom Title Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
          My Wishlist
        </Text>
      </View>

      {wishlistItems.length > 0 ? (
        <FlatList
          data={wishlistItems}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
        />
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
  card: {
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
  image: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  details: {
    flex: 1,
    marginLeft: 12,
    justifyContent: "center",
  },
  brand: {
    fontSize: 10,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  name: {
    fontSize: 14,
    marginBottom: 4,
  },
  price: {
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 8,
  },
  addToCartBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  addToCartText: {
    fontSize: 11,
    marginLeft: 4,
  },
  removeBtn: {
    padding: 8,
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
