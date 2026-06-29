import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";
import { api } from "./api";

class NotificationService {
  private tokenKey = "fcm_token";

  async requestUserPermission(): Promise<boolean> {
    // In a fully integrated production setup, you would request permissions using expo-notifications.
    // Here we simulate checking/requesting permission and return true.
    console.log("Push notification permission requested");
    return true;
  }

  async getFCMToken(): Promise<string> {
    try {
      let token = await AsyncStorage.getItem(this.tokenKey);
      if (!token) {
        // Generate a mock FCM token for development purposes
        token = `fcm-dev-token-${Math.random().toString(36).substring(2, 15)}-${Date.now()}`;
        await AsyncStorage.setItem(this.tokenKey, token);
      }
      return token;
    } catch (err) {
      console.error("Failed to retrieve FCM token:", err);
      return "mock-fcm-token-fallback";
    }
  }

  async registerDevice(userId: string): Promise<boolean> {
    try {
      const fcmToken = await this.getFCMToken();
      console.log(`Registering device with FCM Token for user ${userId}:`, fcmToken);

      const response = await api.post("/auth/device", { fcmToken });
      return response.data.success;
    } catch (err) {
      console.log("Failed to register device token with backend:", err);
      return false;
    }
  }

  // Local simulator to trigger notification previews in development
  triggerLocalNotification(title: string, body: string, data?: any) {
    Alert.alert(
      title,
      body,
      [
        {
          text: "View Details",
          onPress: () => {
            console.log("Notification clicked, payload data:", data);
          },
        },
        { text: "Dismiss", style: "cancel" },
      ],
      { cancelable: true }
    );
  }
}

export const notificationService = new NotificationService();
