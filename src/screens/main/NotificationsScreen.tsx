import React from "react";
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
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTheme } from "../../theme/useTheme";
import { api } from "../../services/api";
import { Notification } from "../../types";

export default function NotificationsScreen() {
  const { colors, typography } = useTheme();
  const queryClient = useQueryClient();

  // Fetch notifications
  const { data: notifications, isLoading, refetch, isRefetching } = useQuery<Notification[]>({
    queryKey: ["notifications"],
    queryFn: async () => {
      const res = await api.get("/notifications/customer");
      return res.data.data;
    },
  });

  // Mark as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.patch(`/notifications/${id}/read`);
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const getNotificationIcon = (type: Notification["type"]) => {
    switch (type) {
      case "ORDER":
        return { name: "cube-outline", color: colors.primary };
      case "PROMOTIONAL":
        return { name: "pricetag-outline", color: "#FF9800" };
      case "SYSTEM":
        return { name: "settings-outline", color: "#607D8B" };
      case "BROADCAST":
        return { name: "megaphone-outline", color: "#2196F3" };
      default:
        return { name: "notifications-outline", color: colors.text };
    }
  };

  const handleNotificationPress = (item: Notification) => {
    if (!item.isRead) {
      markAsReadMutation.mutate(item.id);
    }
  };

  const renderItem = ({ item }: { item: Notification }) => {
    const iconStyle = getNotificationIcon(item.type);
    const timeStr = new Date(item.createdAt).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    return (
      <TouchableOpacity
        style={[
          styles.card,
          { backgroundColor: colors.surface },
          !item.isRead && { borderLeftColor: colors.primary, borderLeftWidth: 4 },
        ]}
        onPress={() => handleNotificationPress(item)}
        activeOpacity={0.8}
      >
        <View style={styles.cardHeader}>
          <View style={styles.iconContainer}>
            <Ionicons name={iconStyle.name as any} size={22} color={iconStyle.color} />
          </View>
          <View style={styles.contentContainer}>
            <View style={styles.titleRow}>
              <Text
                style={[
                  styles.titleText,
                  { color: colors.text, fontFamily: item.isRead ? typography.fontFamily.medium : typography.fontFamily.bold },
                ]}
                numberOfLines={1}
              >
                {item.title}
              </Text>
              <Text style={[styles.timeText, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
                {timeStr}
              </Text>
            </View>
            <Text
              style={[
                styles.bodyText,
                { color: colors.textMuted, fontFamily: typography.fontFamily.regular },
              ]}
              numberOfLines={2}
            >
              {item.body}
            </Text>

            {item.imageUrl && (
              <Image source={item.imageUrl} style={styles.bannerImage} contentFit="cover" />
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="notifications-off-outline" size={80} color={colors.textMuted} />
        <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
          No Notifications
        </Text>
        <Text style={[styles.emptyText, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
          We will notify you here when order updates, exciting offers, or promotions arrive.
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
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={renderEmptyState}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} colors={[colors.primary]} />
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
  listContainer: {
    padding: 16,
    flexGrow: 1,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  iconContainer: {
    marginRight: 14,
    marginTop: 2,
  },
  contentContainer: {
    flex: 1,
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 4,
  },
  titleText: {
    fontSize: 14,
    flex: 1,
    marginRight: 8,
  },
  timeText: {
    fontSize: 10,
  },
  bodyText: {
    fontSize: 13,
    lineHeight: 18,
  },
  bannerImage: {
    width: "100%",
    height: 120,
    borderRadius: 8,
    marginTop: 10,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 100,
  },
  emptyTitle: {
    fontSize: 18,
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
    marginTop: 8,
    paddingHorizontal: 40,
  },
});
