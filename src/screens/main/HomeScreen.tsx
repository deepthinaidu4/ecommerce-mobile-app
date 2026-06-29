import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  Dimensions,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery } from "@tanstack/react-query";
import { RootStackParamList } from "../../navigation/types";
import { useTheme } from "../../theme/useTheme";
import { api } from "../../services/api";
import { Product, Category, Banner, Offer } from "../../types";
import { formatCurrency, getDiscountPercentage } from "../../utils";

const { width } = Dimensions.get("window");

export default function HomeScreen() {
  const { colors, typography, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [refreshing, setRefreshing] = useState(false);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);

  // Load recently viewed IDs from local storage
  const loadRecentlyViewed = async () => {
    try {
      const stored = await AsyncStorage.getItem("recentlyViewed");
      if (stored) {
        setRecentlyViewedIds(JSON.parse(stored).slice(0, 10)); // Limit to 10
      } else {
        setRecentlyViewedIds([]);
      }
    } catch (err) {
      console.log("Failed to load recently viewed IDs:", err);
    }
  };

  useEffect(() => {
    loadRecentlyViewed();
    // Add listener to reload when screen is focused
    const unsubscribe = navigation.addListener("focus", () => {
      loadRecentlyViewed();
      refetchRecentlyViewed();
    });
    return unsubscribe;
  }, [navigation]);

  // Queries
  const { data: banners, isLoading: loadingBanners, refetch: refetchBanners } = useQuery<Banner[]>({
    queryKey: ["banners"],
    queryFn: async () => {
      const res = await api.get("/banners/active");
      return res.data.data;
    },
  });

  const { data: categories, isLoading: loadingCategories, refetch: refetchCategories } = useQuery<Category[]>({
    queryKey: ["categories"],
    queryFn: async () => {
      const res = await api.get("/categories");
      // Filter only active root-level categories
      return res.data.data.filter((c: Category) => c.isActive && !c.parentId);
    },
  });

  const { data: offers, isLoading: loadingOffers, refetch: refetchOffers } = useQuery<Offer[]>({
    queryKey: ["offers"],
    queryFn: async () => {
      const res = await api.get("/offers");
      return res.data.data.filter((o: Offer) => o.isActive);
    },
  });

  const { data: featuredProducts, isLoading: loadingFeatured, refetch: refetchFeatured } = useQuery<Product[]>({
    queryKey: ["products-featured"],
    queryFn: async () => {
      const res = await api.get("/products/featured");
      return res.data.data;
    },
  });

  const { data: bestSellers, isLoading: loadingBest, refetch: refetchBest } = useQuery<Product[]>({
    queryKey: ["products-best-sellers"],
    queryFn: async () => {
      const res = await api.get("/products/best-sellers");
      return res.data.data;
    },
  });

  const { data: newArrivals, isLoading: loadingNew, refetch: refetchNew } = useQuery<Product[]>({
    queryKey: ["products-new-arrivals"],
    queryFn: async () => {
      const res = await api.get("/products/new-arrivals");
      return res.data.data;
    },
  });

  const { data: recentlyViewed, isLoading: loadingRecent, refetch: refetchRecentlyViewed } = useQuery<Product[]>({
    queryKey: ["products-recently-viewed", recentlyViewedIds],
    queryFn: async () => {
      if (recentlyViewedIds.length === 0) return [];
      const res = await api.post("/products/recently-viewed", { productIds: recentlyViewedIds });
      return res.data.data;
    },
    enabled: recentlyViewedIds.length > 0,
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      refetchBanners(),
      refetchCategories(),
      refetchOffers(),
      refetchFeatured(),
      refetchBest(),
      refetchNew(),
      loadRecentlyViewed().then(() => refetchRecentlyViewed()),
    ]);
    setRefreshing(false);
  };

  const handleBannerPress = (banner: Banner) => {
    if (banner.linkType === "PRODUCT" && banner.productId) {
      navigation.navigate("ProductDetails", { productId: banner.productId });
    } else if (banner.linkType === "CATEGORY" && banner.categoryId) {
      // Navigate to search tab with categoryId pre-selected
      navigation.navigate("MainTabs");
      // @ts-ignore
      navigation.navigate("SearchTab", { categoryId: banner.categoryId });
    }
  };

  const renderProductItem = ({ item }: { item: Product }) => {
    const primaryImg = item.images.find((i) => i.isPrimary) || item.images[0];
    const discount = getDiscountPercentage(item.basePrice, item.salePrice);
    const hasDiscount = !!item.salePrice && discount > 0;
    const currentPrice = item.salePrice ? item.salePrice : item.basePrice;

    return (
      <TouchableOpacity
        style={[styles.productCard, { backgroundColor: colors.surface }]}
        onPress={() => navigation.navigate("ProductDetails", { productId: item.id })}
      >
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: primaryImg?.url }}
            style={styles.productImage}
            contentFit="cover"
            transition={300}
          />
          {hasDiscount && (
            <View style={[styles.badge, { backgroundColor: colors.error }]}>
              <Text style={styles.badgeText}>{discount}% OFF</Text>
            </View>
          )}
        </View>
        <View style={styles.productInfo}>
          <Text style={[styles.productBrand, { color: colors.textMuted }]}>
            {item.brand?.name || "Premium"}
          </Text>
          <Text style={[styles.productName, { color: colors.text }]} numberOfLines={2}>
            {item.name}
          </Text>
          <View style={styles.priceRow}>
            <Text style={[styles.productPrice, { color: colors.primary }]}>
              {formatCurrency(currentPrice)}
            </Text>
            {hasDiscount && (
              <Text style={[styles.originalPrice, { color: colors.textMuted }]}>
                {formatCurrency(item.basePrice)}
              </Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderSkeleton = () => (
    <View style={styles.skeletonContainer}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );

  const isDataLoading =
    loadingBanners ||
    loadingCategories ||
    loadingOffers ||
    loadingFeatured ||
    loadingBest ||
    loadingNew;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header bar */}
      <View style={[styles.headerBar, { borderBottomColor: colors.border }]}>
        <Text style={[styles.logoText, { color: colors.primary, fontFamily: typography.fontFamily.bold }]}>
          AURA
        </Text>
        <View style={styles.headerIcons}>
          <TouchableOpacity onPress={() => navigation.navigate("Notifications")} style={styles.iconButton}>
            <Ionicons name="notifications-outline" size={24} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate("Settings")} style={styles.iconButton}>
            <Ionicons name="settings-outline" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
      >
        {isDataLoading ? (
          renderSkeleton()
        ) : (
          <>
            {/* Banner Slider */}
            {banners && banners.length > 0 && (
              <FlatList
                data={banners}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity onPress={() => handleBannerPress(item)} activeOpacity={0.9}>
                    <Image source={{ uri: item.image }} style={styles.bannerImage} contentFit="cover" />
                    <View style={[styles.bannerOverlay, { backgroundColor: colors.overlay }]}>
                      <Text style={styles.bannerTitle}>{item.title}</Text>
                      {item.subtitle && <Text style={styles.bannerSubtitle}>{item.subtitle}</Text>}
                    </View>
                  </TouchableOpacity>
                )}
              />
            )}

            {/* Categories Grid */}
            {categories && categories.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
                  Categories
                </Text>
                <FlatList
                  data={categories}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={styles.categoriesList}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.categoryItem}
                      onPress={() => {
                        navigation.navigate("MainTabs");
                        // @ts-ignore
                        navigation.navigate("SearchTab", { categoryId: item.id });
                      }}
                    >
                      <View style={[styles.categoryIconContainer, { backgroundColor: colors.surface }]}>
                        {item.image ? (
                          <Image source={{ uri: item.image }} style={styles.categoryIcon} contentFit="cover" />
                        ) : (
                          <Ionicons name="grid-outline" size={24} color={colors.primary} />
                        )}
                      </View>
                      <Text style={[styles.categoryName, { color: colors.text }]} numberOfLines={1}>
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  )}
                />
              </View>
            )}

            {/* Today's Offers */}
            {offers && offers.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
                  Today's Offers
                </Text>
                <FlatList
                  data={offers}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={styles.horizontalList}
                  renderItem={({ item }) => (
                    <View style={[styles.offerCard, { backgroundColor: colors.primaryLight }]}>
                      <View style={styles.offerContent}>
                        <Text style={[styles.offerBadge, { color: colors.primaryDark }]}>
                          {item.offerType.replace("_", " ")}
                        </Text>
                        <Text style={[styles.offerTitle, { color: colors.text }]}>{item.name}</Text>
                        <Text style={[styles.offerDesc, { color: colors.textSecondary }]} numberOfLines={2}>
                          {item.description}
                        </Text>
                      </View>
                      <Image source={{ uri: item.bannerImage }} style={styles.offerImage} contentFit="cover" />
                    </View>
                  )}
                />
              </View>
            )}

            {/* Featured Products */}
            {featuredProducts && featuredProducts.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
                    Featured Products
                  </Text>
                </View>
                <FlatList
                  data={featuredProducts}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={styles.horizontalList}
                  renderItem={renderProductItem}
                />
              </View>
            )}

            {/* Best Sellers */}
            {bestSellers && bestSellers.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
                    Best Sellers
                  </Text>
                </View>
                <FlatList
                  data={bestSellers}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={styles.horizontalList}
                  renderItem={renderProductItem}
                />
              </View>
            )}

            {/* New Arrivals */}
            {newArrivals && newArrivals.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
                    New Arrivals
                  </Text>
                </View>
                <FlatList
                  data={newArrivals}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={styles.horizontalList}
                  renderItem={renderProductItem}
                />
              </View>
            )}

            {/* Recently Viewed */}
            {recentlyViewedIds.length > 0 && recentlyViewed && recentlyViewed.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
                  Recently Viewed
                </Text>
                <FlatList
                  data={recentlyViewed}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={styles.horizontalList}
                  renderItem={renderProductItem}
                />
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    height: 60,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  logoText: {
    fontSize: 24,
    fontWeight: "bold",
    letterSpacing: 2,
  },
  headerIcons: {
    flexDirection: "row",
  },
  iconButton: {
    marginLeft: 16,
    padding: 4,
  },
  skeletonContainer: {
    height: 400,
    justifyContent: "center",
    alignItems: "center",
  },
  bannerImage: {
    width: width,
    height: 180,
  },
  bannerOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "flex-end",
    padding: 16,
  },
  bannerTitle: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "bold",
  },
  bannerSubtitle: {
    color: "#e2e8f0",
    fontSize: 14,
    marginTop: 4,
  },
  section: {
    marginTop: 24,
    paddingBottom: 8,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  categoriesList: {
    paddingHorizontal: 12,
  },
  categoryItem: {
    alignItems: "center",
    marginHorizontal: 8,
    width: 70,
  },
  categoryIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  categoryIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  categoryName: {
    fontSize: 12,
    marginTop: 6,
    textAlign: "center",
    width: "100%",
  },
  horizontalList: {
    paddingHorizontal: 12,
  },
  productCard: {
    width: 150,
    marginHorizontal: 8,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  imageContainer: {
    width: "100%",
    height: 140,
    position: "relative",
  },
  productImage: {
    width: "100%",
    height: "100%",
  },
  badge: {
    position: "absolute",
    top: 8,
    left: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    color: "#ffffff",
    fontSize: 9,
    fontWeight: "bold",
  },
  productInfo: {
    padding: 10,
  },
  productBrand: {
    fontSize: 10,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  productName: {
    fontSize: 13,
    fontWeight: "600",
    height: 36,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: "bold",
  },
  originalPrice: {
    fontSize: 11,
    textDecorationLine: "line-through",
    marginLeft: 6,
  },
  offerCard: {
    flexDirection: "row",
    width: width - 48,
    height: 120,
    marginHorizontal: 8,
    borderRadius: 16,
    overflow: "hidden",
    alignItems: "center",
  },
  offerContent: {
    flex: 1,
    padding: 16,
  },
  offerBadge: {
    fontSize: 10,
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  offerTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 4,
  },
  offerDesc: {
    fontSize: 12,
    marginTop: 2,
  },
  offerImage: {
    width: 100,
    height: "100%",
  },
});
