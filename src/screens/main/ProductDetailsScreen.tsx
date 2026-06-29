import React, { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Dimensions,
  Share,
  Platform,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRoute, useNavigation, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { RootStackParamList } from "../../navigation/types";
import { useTheme } from "../../theme/useTheme";
import { api } from "../../services/api";
import { Product, ProductVariant, Review } from "../../types";
import { formatCurrency, getDiscountPercentage, shareProduct } from "../../utils";

const { width } = Dimensions.get("window");

type ProductDetailsRouteProp = RouteProp<RootStackParamList, "ProductDetails">;

export default function ProductDetailsScreen() {
  const { colors, typography } = useTheme();
  const route = useRoute<ProductDetailsRouteProp>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();

  const { productId } = route.params;

  // Selected state
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Fetch product
  const { data: product, isLoading, error } = useQuery<Product>({
    queryKey: ["product", productId],
    queryFn: async () => {
      const res = await api.get(`/products/${productId}`);
      return res.data.data;
    },
  });

  // Fetch reviews
  const { data: reviews } = useQuery<Review[]>({
    queryKey: ["product-reviews", productId],
    queryFn: async () => {
      const res = await api.get(`/reviews/product/${productId}`);
      return res.data.data;
    },
  });

  // Fetch related products
  const { data: relatedProducts } = useQuery<Product[]>({
    queryKey: ["product-related", productId],
    queryFn: async () => {
      const res = await api.get(`/products/${productId}/related`);
      return res.data.data;
    },
  });

  // Fetch wishlist to see if this product is in it
  const { data: wishlist } = useQuery({
    queryKey: ["wishlist"],
    queryFn: async () => {
      const res = await api.get("/wishlist");
      return res.data.data;
    },
  });

  const isWishlisted = wishlist?.items?.some((item: any) => item.productId === productId) || false;

  // Mutation to toggle wishlist
  const toggleWishlistMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post("/wishlist/toggle", { productId });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
    },
    onError: (err: any) => {
      Alert.alert("Error", err.response?.data?.message || "Failed to update wishlist");
    },
  });

  // Mutation to add item to cart
  const addToCartMutation = useMutation({
    mutationFn: async (payload: { productId: string; variantId: string | null; quantity: number }) => {
      const res = await api.post("/cart/items", payload);
      return res.data.data;
    },
    onSuccess: () => {
      Alert.alert("Success", "Product added to cart!");
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: (err: any) => {
      Alert.alert("Error", err.response?.data?.message || "Failed to add product to cart");
    },
  });

  // Save product to recently viewed list in storage
  useEffect(() => {
    if (productId) {
      const saveRecentlyViewed = async () => {
        try {
          const stored = await AsyncStorage.getItem("recentlyViewed");
          let list: string[] = stored ? JSON.parse(stored) : [];
          list = [productId, ...list.filter((id) => id !== productId)].slice(0, 10);
          await AsyncStorage.setItem("recentlyViewed", JSON.stringify(list));
        } catch (err) {
          console.log("Failed to save recently viewed product:", err);
        }
      };
      saveRecentlyViewed();
    }
  }, [productId]);

  // Set default variants if available
  useEffect(() => {
    if (product?.variants && product.variants.length > 0) {
      const firstVariant = product.variants[0];
      if (firstVariant.color) setSelectedColor(firstVariant.color);
      if (firstVariant.size) setSelectedSize(firstVariant.size);
    }
  }, [product]);

  if (isLoading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (error || !product) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.error }]}>Product not found</Text>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: colors.primary }]} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Calculate prices based on selected variant
  let currentPrice = product.salePrice ? parseFloat(product.salePrice as string) : parseFloat(product.basePrice as string);
  let selectedVariant: ProductVariant | null = null;
  let currentStock = product.stock;

  if (product.variants && product.variants.length > 0) {
    const matched = product.variants.find(
      (v) =>
        (!selectedColor || v.color === selectedColor) &&
        (!selectedSize || v.size === selectedSize)
    );

    if (matched) {
      selectedVariant = matched;
      currentPrice = parseFloat(matched.price as string);
      currentStock = matched.stock;
    }
  }

  const discount = getDiscountPercentage(product.basePrice, product.salePrice);
  const hasDiscount = !selectedVariant && !!product.salePrice && discount > 0;
  const isOutOfStock = currentStock <= 0;

  // Handle Add to Cart
  const handleAddToCart = () => {
    if (isOutOfStock) {
      Alert.alert("Out of Stock", "This variant is currently out of stock.");
      return;
    }

    addToCartMutation.mutate({
      productId: product.id,
      variantId: selectedVariant ? selectedVariant.id : null,
      quantity,
    });
  };

  const productImages = product.images.length > 0 ? product.images : [{ url: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80", id: "default" }];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Images Carousel */}
        <View style={styles.carouselContainer}>
          <FlatList
            data={productImages}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={(e) => {
              const slide = Math.round(e.nativeEvent.contentOffset.x / width);
              setActiveImageIndex(slide);
            }}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <Image source={{ uri: item.url }} style={styles.carouselImage} contentFit="contain" />
            )}
          />
          {productImages.length > 1 && (
            <View style={styles.paginationRow}>
              {productImages.map((_, i) => (
                <View
                  key={i}
                  style={[
                    styles.paginationDot,
                    { backgroundColor: i === activeImageIndex ? colors.primary : colors.border },
                  ]}
                />
              ))}
            </View>
          )}

          {/* Floating actions */}
          <TouchableOpacity
            style={[styles.floatingAction, { top: 12, right: 64, backgroundColor: colors.surface }]}
            onPress={() => shareProduct(product.name, product.id)}
          >
            <Ionicons name="share-outline" size={20} color={colors.text} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.floatingAction, { top: 12, right: 16, backgroundColor: colors.surface }]}
            onPress={() => toggleWishlistMutation.mutate()}
          >
            <Ionicons
              name={isWishlisted ? "heart" : "heart-outline"}
              size={20}
              color={isWishlisted ? colors.error : colors.text}
            />
          </TouchableOpacity>
        </View>

        {/* Product Details info */}
        <View style={[styles.detailsSection, { backgroundColor: colors.surface }]}>
          <Text style={[styles.brandText, { color: colors.textMuted }]}>{product.brand?.name || "Premium"}</Text>
          <Text style={[styles.nameText, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>{product.name}</Text>

          {/* Pricing */}
          <View style={styles.priceContainer}>
            <Text style={[styles.priceText, { color: colors.primary }]}>{formatCurrency(currentPrice)}</Text>
            {hasDiscount && (
              <>
                <Text style={[styles.originalPriceText, { color: colors.textMuted }]}>
                  {formatCurrency(product.basePrice)}
                </Text>
                <Text style={[styles.discountText, { color: colors.error }]}>{discount}% OFF</Text>
              </>
            )}
          </View>

          {/* Stock Info */}
          <View style={styles.stockRow}>
            <View style={[styles.stockIndicator, { backgroundColor: isOutOfStock ? colors.error : colors.success }]} />
            <Text style={[styles.stockText, { color: isOutOfStock ? colors.error : colors.success }]}>
              {isOutOfStock ? "Out of Stock" : `In Stock (${currentStock} available)`}
            </Text>
          </View>

          {/* Colors Selection */}
          {product.colors && product.colors.length > 0 && (
            <View style={styles.variantContainer}>
              <Text style={[styles.variantLabel, { color: colors.text }]}>Color</Text>
              <View style={styles.variantList}>
                {product.colors.map((color) => (
                  <TouchableOpacity
                    key={color}
                    style={[
                      styles.variantBadge,
                      {
                        backgroundColor: selectedColor === color ? colors.primaryLight : colors.background,
                        borderColor: selectedColor === color ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => setSelectedColor(color)}
                  >
                    <Text style={[styles.variantText, { color: selectedColor === color ? colors.primaryDark : colors.text }]}>
                      {color}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Sizes Selection */}
          {product.sizes && product.sizes.length > 0 && (
            <View style={styles.variantContainer}>
              <Text style={[styles.variantLabel, { color: colors.text }]}>Size</Text>
              <View style={styles.variantList}>
                {product.sizes.map((size) => (
                  <TouchableOpacity
                    key={size}
                    style={[
                      styles.variantBadge,
                      {
                        backgroundColor: selectedSize === size ? colors.primaryLight : colors.background,
                        borderColor: selectedSize === size ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => setSelectedSize(size)}
                  >
                    <Text style={[styles.variantText, { color: selectedSize === size ? colors.primaryDark : colors.text }]}>
                      {size}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Description */}
          {product.description && (
            <View style={styles.descriptionContainer}>
              <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
                Description
              </Text>
              <Text style={[styles.descriptionText, { color: colors.textSecondary }]}>{product.description}</Text>
            </View>
          )}
        </View>

        {/* Product Reviews */}
        <View style={[styles.reviewsSection, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <View style={styles.reviewsHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
              Reviews ({reviews?.length || 0})
            </Text>
            {reviews && reviews.length > 0 && (
              <TouchableOpacity onPress={() => navigation.navigate("ProductReviews", { productId: product.id })}>
                <Text style={[styles.viewAllText, { color: colors.primary, fontFamily: typography.fontFamily.medium }]}>
                  View All
                </Text>
              </TouchableOpacity>
            )}
          </View>
          {reviews && reviews.length > 0 ? (
            reviews.slice(0, 3).map((review) => (
              <View key={review.id} style={[styles.reviewCard, { borderBottomColor: colors.border }]}>
                <View style={styles.reviewHeader}>
                  <Text style={[styles.reviewUser, { color: colors.text, fontFamily: typography.fontFamily.medium }]}>
                    {review.user?.firstName} {review.user?.lastName}
                  </Text>
                  <View style={styles.ratingRow}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Ionicons
                        key={s}
                        name={s <= review.rating ? "star" : "star-outline"}
                        size={14}
                        color={colors.accent}
                      />
                    ))}
                  </View>
                </View>
                <Text style={[styles.reviewTitle, { color: colors.text }]}>{review.title}</Text>
                {review.comment && <Text style={[styles.reviewComment, { color: colors.textSecondary }]}>{review.comment}</Text>}
              </View>
            ))
          ) : (
            <Text style={[styles.noReviewsText, { color: colors.textMuted }]}>No reviews yet.</Text>
          )}
        </View>

        {/* Related Products */}
        {relatedProducts && relatedProducts.length > 0 && (
          <View style={styles.relatedSection}>
            <Text style={[styles.sectionTitle, { color: colors.text, paddingHorizontal: 16, fontFamily: typography.fontFamily.bold }]}>
              Related Products
            </Text>
            <FlatList
              data={relatedProducts}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.relatedList}
              renderItem={({ item }) => {
                const primaryImg = item.images.find((i) => i.isPrimary) || item.images[0];
                return (
                  <TouchableOpacity
                    style={[styles.relatedCard, { backgroundColor: colors.surface }]}
                    onPress={() => navigation.push("ProductDetails", { productId: item.id })}
                  >
                    <Image source={{ uri: primaryImg?.url }} style={styles.relatedImage} contentFit="cover" />
                    <Text style={[styles.relatedName, { color: colors.text }]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={[styles.relatedPrice, { color: colors.primary }]}>
                      {formatCurrency(item.salePrice || item.basePrice)}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        )}
      </ScrollView>

      {/* Sticky Bottom Add to Cart controls */}
      <View style={[styles.bottomBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <View style={[styles.qtyContainer, { backgroundColor: colors.background }]}>
          <TouchableOpacity onPress={() => setQuantity(Math.max(1, quantity - 1))} style={styles.qtyBtn}>
            <Ionicons name="remove" size={16} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.qtyText, { color: colors.text, fontFamily: typography.fontFamily.medium }]}>
            {quantity}
          </Text>
          <TouchableOpacity onPress={() => setQuantity(Math.min(currentStock, quantity + 1))} style={styles.qtyBtn}>
            <Ionicons name="add" size={16} color={colors.text} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[
            styles.addCartBtn,
            { backgroundColor: isOutOfStock ? colors.border : colors.primary },
          ]}
          onPress={handleAddToCart}
          disabled={isOutOfStock || addToCartMutation.isPending}
        >
          {addToCartMutation.isPending ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={[styles.addCartText, { fontFamily: typography.fontFamily.bold }]}>
              {isOutOfStock ? "Out of Stock" : "Add to Cart"}
            </Text>
          )}
        </TouchableOpacity>
      </View>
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
  errorText: {
    fontSize: 16,
    marginBottom: 16,
  },
  backBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backBtnText: {
    color: "#ffffff",
    fontWeight: "bold",
  },
  carouselContainer: {
    width: width,
    height: 320,
    backgroundColor: "#ffffff",
    position: "relative",
  },
  carouselImage: {
    width: width,
    height: 320,
  },
  paginationRow: {
    position: "absolute",
    bottom: 12,
    width: "100%",
    flexDirection: "row",
    justifyContent: "center",
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  floatingAction: {
    position: "absolute",
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  detailsSection: {
    padding: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  brandText: {
    fontSize: 12,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  nameText: {
    fontSize: 20,
    lineHeight: 26,
    marginBottom: 8,
  },
  priceContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 8,
  },
  priceText: {
    fontSize: 22,
    fontWeight: "bold",
  },
  originalPriceText: {
    fontSize: 16,
    textDecorationLine: "line-through",
    marginLeft: 10,
  },
  discountText: {
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 10,
  },
  stockRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 8,
  },
  stockIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  stockText: {
    fontSize: 13,
  },
  variantContainer: {
    marginTop: 16,
  },
  variantLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  variantList: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  variantBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1.5,
    marginRight: 8,
    marginBottom: 8,
  },
  variantText: {
    fontSize: 13,
    fontWeight: "500",
  },
  descriptionContainer: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 8,
  },
  descriptionText: {
    fontSize: 14,
    lineHeight: 20,
  },
  reviewsSection: {
    marginTop: 12,
    padding: 16,
  },
  reviewsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  viewAllText: {
    fontSize: 13,
  },
  reviewCard: {
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  reviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  reviewUser: {
    fontSize: 13,
  },
  ratingRow: {
    flexDirection: "row",
  },
  reviewTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
  },
  reviewComment: {
    fontSize: 13,
    lineHeight: 18,
  },
  noReviewsText: {
    fontSize: 13,
    marginTop: 4,
  },
  relatedSection: {
    marginTop: 24,
    paddingBottom: 24,
  },
  relatedList: {
    paddingHorizontal: 12,
    marginTop: 8,
  },
  relatedCard: {
    width: 120,
    marginHorizontal: 8,
    borderRadius: 8,
    overflow: "hidden",
    padding: 8,
  },
  relatedImage: {
    width: "100%",
    height: 100,
    borderRadius: 6,
  },
  relatedName: {
    fontSize: 12,
    fontWeight: "600",
    marginTop: 6,
  },
  relatedPrice: {
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 2,
  },
  bottomBar: {
    height: 72,
    flexDirection: "row",
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
  },
  qtyContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: 44,
    borderRadius: 8,
    paddingHorizontal: 8,
  },
  qtyBtn: {
    width: 28,
    height: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  qtyText: {
    fontSize: 15,
    marginHorizontal: 12,
  },
  addCartBtn: {
    flex: 1,
    height: 44,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 16,
  },
  addCartText: {
    color: "#ffffff",
    fontSize: 15,
  },
});