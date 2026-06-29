import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  Modal,
  ScrollView,
  RefreshControl,
  SafeAreaView,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { RootStackParamList, MainTabParamList } from "../../navigation/types";
import { useTheme } from "../../theme/useTheme";
import { api } from "../../services/api";
import { Product, Category, Brand } from "../../types";
import { formatCurrency, getDiscountPercentage } from "../../utils";

type SearchScreenRouteProp = RouteProp<MainTabParamList, "SearchTab">;

export default function SearchScreen() {
  const { colors, typography } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<SearchScreenRouteProp>();

  // Search input & results state
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Filters state
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minRating, setMinRating] = useState<number | null>(null);
  
  // Sorting state
  const [sortBy, setSortBy] = useState<"createdAt" | "price" | "popularity">("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  
  // Modals visibility
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [sortModalVisible, setSortModalVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Handle route params (e.g. category selected from Home screen)
  useEffect(() => {
    // @ts-ignore
    if (route.params?.categoryId) {
      // @ts-ignore
      setSelectedCategory(route.params.categoryId);
    }
  }, [route.params]);

  // Handle search query debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Load recent searches from AsyncStorage
  const loadRecentSearches = async () => {
    try {
      const stored = await AsyncStorage.getItem("recentSearches");
      if (stored) {
        setRecentSearches(JSON.parse(stored));
      }
    } catch (err) {
      console.log("Failed to load recent searches:", err);
    }
  };

  useEffect(() => {
    loadRecentSearches();
  }, []);

  const saveRecentSearch = async (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;

    let updated = [trimmed, ...recentSearches.filter((s) => s !== trimmed)];
    updated = updated.slice(0, 5); // Keep last 5 searches
    setRecentSearches(updated);
    try {
      await AsyncStorage.setItem("recentSearches", JSON.stringify(updated));
    } catch (err) {
      console.log("Failed to save search:", err);
    }
  };

  // Queries for dropdowns (Categories and Brands)
  const { data: categories } = useQuery<Category[]>({
    queryKey: ["categories-search"],
    queryFn: async () => {
      const res = await api.get("/categories");
      return res.data.data.filter((c: Category) => c.isActive && !c.parentId);
    },
  });

  const { data: brands } = useQuery<Brand[]>({
    queryKey: ["brands-search"],
    queryFn: async () => {
      const res = await api.get("/brands");
      return res.data.data.filter((b: Brand) => b.isActive);
    },
  });

  // Query products based on search/filter/sort parameters
  const {
    data: productsData,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: [
      "search-products",
      debouncedQuery,
      selectedCategory,
      selectedBrand,
      minPrice,
      maxPrice,
      minRating,
      sortBy,
      sortOrder,
    ],
    queryFn: async () => {
      const params: any = {
        limit: "50",
        sortBy: sortBy === "popularity" ? "createdAt" : sortBy, // popularity maps to createdAt on backend for simplicity or can be handled
        sortOrder,
      };

      if (debouncedQuery) params.search = debouncedQuery;
      if (selectedCategory) params.categoryId = selectedCategory;
      if (selectedBrand) params.brandId = selectedBrand;

      const res = await api.get("/products", { params });
      let list: Product[] = res.data.data.data;

      // Apply price filter locally since backend has basic filters only
      if (minPrice) {
        list = list.filter((p) => {
          const price = p.salePrice ? Number(p.salePrice) : Number(p.basePrice);
          return price >= parseFloat(minPrice);
        });
      }
      if (maxPrice) {
        list = list.filter((p) => {
          const price = p.salePrice ? Number(p.salePrice) : Number(p.basePrice);
          return price <= parseFloat(maxPrice);
        });
      }

      // In a real application, ratings would be fetched. We'll simulate minRating filtering
      // since reviews/averageRating details are loaded in ProductDetails
      return list;
    },
  });

  const products = productsData || [];

  const handleSearchSubmit = () => {
    saveRecentSearch(searchQuery);
    setShowSuggestions(false);
  };

  const handleRecentSearchPress = (query: string) => {
    setSearchQuery(query);
    setDebouncedQuery(query);
    saveRecentSearch(query);
    setShowSuggestions(false);
  };

  const clearRecentSearches = async () => {
    setRecentSearches([]);
    await AsyncStorage.removeItem("recentSearches");
  };

  const resetFilters = () => {
    setSelectedCategory(null);
    setSelectedBrand(null);
    setMinPrice("");
    setMaxPrice("");
    setMinRating(null);
  };

  const handleSortSelection = (by: "createdAt" | "price" | "popularity", order: "asc" | "desc") => {
    setSortBy(by);
    setSortOrder(order);
    setSortModalVisible(false);
  };

  const getSortLabel = () => {
    if (sortBy === "price") {
      return sortOrder === "asc" ? "Price: Low to High" : "Price: High to Low";
    }
    if (sortBy === "popularity") return "Popularity";
    return "Newest";
  };

  const renderProductItem = ({ item }: { item: Product }) => {
    const primaryImg = item.images.find((i) => i.isPrimary) || item.images[0];
    const discount = getDiscountPercentage(item.basePrice, item.salePrice);
    const hasDiscount = !!item.salePrice && discount > 0;
    const currentPrice = item.salePrice ? item.salePrice : item.basePrice;

    return (
      <TouchableOpacity
        style={[styles.productCard, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}
        onPress={() => navigation.navigate("ProductDetails", { productId: item.id })}
      >
        <Image
          source={{ uri: primaryImg?.url }}
          style={styles.productImage}
          contentFit="cover"
          transition={200}
        />
        <View style={styles.productInfo}>
          <Text style={[styles.productBrand, { color: colors.textMuted }]} numberOfLines={1}>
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
          <Text style={[styles.stockStatus, { color: item.stock > 0 ? colors.primary : colors.error }]}>
            {item.stock > 0 ? "In Stock" : "Out of Stock"}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Search Input bar */}
      <View style={[styles.searchBarContainer, { borderBottomColor: colors.border }]}>
        <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="search-outline" size={20} color={colors.textMuted} style={styles.searchIcon} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search products..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={(text) => {
              setSearchQuery(text);
              setShowSuggestions(true);
            }}
            onSubmitEditing={handleSearchSubmit}
            onFocus={() => setShowSuggestions(true)}
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")} style={styles.clearIcon}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Suggestion Overlay / Recent Searches */}
      {showSuggestions && (
        <View style={[styles.suggestionsContainer, { backgroundColor: colors.background }]}>
          {recentSearches.length > 0 && (
            <View style={styles.recentContainer}>
              <View style={styles.recentHeader}>
                <Text style={[styles.recentTitle, { color: colors.textSecondary }]}>Recent Searches</Text>
                <TouchableOpacity onPress={clearRecentSearches}>
                  <Text style={[styles.clearText, { color: colors.primary }]}>Clear All</Text>
                </TouchableOpacity>
              </View>
              {recentSearches.map((item, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[styles.recentItem, { borderBottomColor: colors.border }]}
                  onPress={() => handleRecentSearchPress(item)}
                >
                  <Ionicons name="time-outline" size={16} color={colors.textMuted} />
                  <Text style={[styles.recentItemText, { color: colors.text }]}>{item}</Text>
                  <Ionicons name="arrow-forward-outline" size={14} color={colors.textMuted} style={styles.arrowIcon} />
                </TouchableOpacity>
              ))}
            </View>
          )}
          <TouchableOpacity style={styles.dismissOverlay} onPress={() => setShowSuggestions(false)} />
        </View>
      )}

      {/* Filter & Sort Bar */}
      <View style={[styles.filterBar, { borderBottomColor: colors.border }]}>
        <TouchableOpacity style={styles.filterButton} onPress={() => setFilterModalVisible(true)}>
          <Ionicons name="funnel-outline" size={18} color={colors.text} />
          <Text style={[styles.filterText, { color: colors.text }]}>Filters</Text>
          {(selectedCategory || selectedBrand || minPrice || maxPrice || minRating) && (
            <View style={[styles.activeFilterDot, { backgroundColor: colors.primary }]} />
          )}
        </TouchableOpacity>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <TouchableOpacity style={styles.filterButton} onPress={() => setSortModalVisible(true)}>
          <Ionicons name="swap-vertical-outline" size={18} color={colors.text} />
          <Text style={[styles.filterText, { color: colors.text }]}>{getSortLabel()}</Text>
        </TouchableOpacity>
      </View>

      {/* Results list */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : products.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="search-outline" size={64} color={colors.textMuted} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No Products Found</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Try adjusting your filters or search query
          </Text>
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item.id}
          renderItem={renderProductItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
          }
        />
      )}

      {/* Filters Modal */}
      <Modal animationType="slide" transparent={true} visible={filterModalVisible}>
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
                Filters
              </Text>
              <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              {/* Category */}
              <View style={styles.modalSection}>
                <Text style={[styles.modalSectionTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
                  Categories
                </Text>
                <View style={styles.chipsContainer}>
                  {categories?.map((cat) => (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.chip,
                        {
                          borderColor: colors.border,
                          backgroundColor: selectedCategory === cat.id ? colors.primary : colors.surface,
                        },
                      ]}
                      onPress={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
                    >
                      <Text style={[styles.chipText, { color: selectedCategory === cat.id ? "#ffffff" : colors.text }]}>
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Brand */}
              <View style={styles.modalSection}>
                <Text style={[styles.modalSectionTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
                  Brands
                </Text>
                <View style={styles.chipsContainer}>
                  {brands?.map((b) => (
                    <TouchableOpacity
                      key={b.id}
                      style={[
                        styles.chip,
                        {
                          borderColor: colors.border,
                          backgroundColor: selectedBrand === b.id ? colors.primary : colors.surface,
                        },
                      ]}
                      onPress={() => setSelectedBrand(selectedBrand === b.id ? null : b.id)}
                    >
                      <Text style={[styles.chipText, { color: selectedBrand === b.id ? "#ffffff" : colors.text }]}>
                        {b.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Price Range */}
              <View style={styles.modalSection}>
                <Text style={[styles.modalSectionTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
                  Price Range
                </Text>
                <View style={styles.priceInputRow}>
                  <TextInput
                    style={[styles.priceInput, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border }]}
                    placeholder="Min Price"
                    placeholderTextColor={colors.textMuted}
                    value={minPrice}
                    onChangeText={setMinPrice}
                    keyboardType="numeric"
                  />
                  <Text style={{ marginHorizontal: 12, color: colors.text }}>to</Text>
                  <TextInput
                    style={[styles.priceInput, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border }]}
                    placeholder="Max Price"
                    placeholderTextColor={colors.textMuted}
                    value={maxPrice}
                    onChangeText={setMaxPrice}
                    keyboardType="numeric"
                  />
                </View>
              </View>
            </ScrollView>

            <View style={[styles.modalFooter, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                style={[styles.resetButton, { borderColor: colors.border }]}
                onPress={resetFilters}
              >
                <Text style={[styles.resetText, { color: colors.text }]}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.applyButton, { backgroundColor: colors.primary }]}
                onPress={() => setFilterModalVisible(false)}
              >
                <Text style={styles.applyText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Sort Modal */}
      <Modal animationType="slide" transparent={true} visible={sortModalVisible}>
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.background, justifyContent: "flex-end", height: "auto", maxHeight: 350 }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
                Sort By
              </Text>
              <TouchableOpacity onPress={() => setSortModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <View style={styles.sortListContainer}>
              <TouchableOpacity
                style={[styles.sortItem, { borderBottomColor: colors.border }]}
                onPress={() => handleSortSelection("createdAt", "desc")}
              >
                <Text style={[styles.sortText, { color: colors.text }]}>Newest</Text>
                {sortBy === "createdAt" && sortOrder === "desc" && (
                  <Ionicons name="checkmark" size={20} color={colors.primary} />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.sortItem, { borderBottomColor: colors.border }]}
                onPress={() => handleSortSelection("price", "asc")}
              >
                <Text style={[styles.sortText, { color: colors.text }]}>Price: Low to High</Text>
                {sortBy === "price" && sortOrder === "asc" && (
                  <Ionicons name="checkmark" size={20} color={colors.primary} />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.sortItem, { borderBottomColor: colors.border }]}
                onPress={() => handleSortSelection("price", "desc")}
              >
                <Text style={[styles.sortText, { color: colors.text }]}>Price: High to Low</Text>
                {sortBy === "price" && sortOrder === "desc" && (
                  <Ionicons name="checkmark" size={20} color={colors.primary} />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchBarContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    height: 46,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  clearIcon: {
    padding: 4,
  },
  suggestionsContainer: {
    position: "absolute",
    top: 70,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
  },
  dismissOverlay: {
    flex: 1,
  },
  recentContainer: {
    padding: 16,
  },
  recentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  recentTitle: {
    fontSize: 13,
    fontWeight: "600",
  },
  clearText: {
    fontSize: 13,
    fontWeight: "bold",
  },
  recentItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  recentItemText: {
    fontSize: 14,
    marginLeft: 12,
  },
  arrowIcon: {
    marginLeft: "auto",
  },
  filterBar: {
    flexDirection: "row",
    height: 50,
    borderBottomWidth: 1,
  },
  filterButton: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  filterText: {
    fontSize: 14,
    marginLeft: 8,
    fontWeight: "500",
  },
  activeFilterDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginLeft: 4,
  },
  divider: {
    width: 1,
    height: 30,
    alignSelf: "center",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: "center",
  },
  listContent: {
    paddingBottom: 24,
  },
  productCard: {
    flexDirection: "row",
    padding: 16,
    borderBottomWidth: 1,
  },
  productImage: {
    width: 90,
    height: 90,
    borderRadius: 8,
  },
  productInfo: {
    flex: 1,
    marginLeft: 16,
    justifyContent: "center",
  },
  productBrand: {
    fontSize: 10,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  productName: {
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 18,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
  },
  productPrice: {
    fontSize: 15,
    fontWeight: "bold",
  },
  originalPrice: {
    fontSize: 12,
    textDecorationLine: "line-through",
    marginLeft: 8,
  },
  stockStatus: {
    fontSize: 11,
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: "85%",
    paddingBottom: 16,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
  },
  modalScroll: {
    flex: 1,
    paddingHorizontal: 20,
  },
  modalSection: {
    marginTop: 20,
  },
  modalSectionTitle: {
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 12,
  },
  chipsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    marginRight: 8,
    marginBottom: 8,
  },
  chipText: {
    fontSize: 13,
  },
  priceInputRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  priceInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  modalFooter: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
  },
  resetButton: {
    flex: 1,
    height: 48,
    borderWidth: 1.5,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  resetText: {
    fontSize: 14,
    fontWeight: "bold",
  },
  applyButton: {
    flex: 2,
    height: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  applyText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "bold",
  },
  sortListContainer: {
    padding: 16,
  },
  sortItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  sortText: {
    fontSize: 15,
  },
});
