import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSelector } from "react-redux";
import { RootStackParamList } from "./types";
import { RootState } from "../store";
import AuthNavigator from "./AuthNavigator";
import MainTabNavigator from "./MainTabNavigator";
import ProductDetailsScreen from "../screens/main/ProductDetailsScreen";
import ProductReviewsScreen from "../screens/main/ProductReviewsScreen";
import CheckoutScreen from "../screens/main/CheckoutScreen";
import PaymentScreen from "../screens/main/PaymentScreen";
import OrderDetailsScreen from "../screens/main/OrderDetailsScreen";
import OrderTrackingScreen from "../screens/main/OrderTrackingScreen";
import AddressListScreen from "../screens/main/AddressListScreen";
import AddEditAddressScreen from "../screens/main/AddEditAddressScreen";
import SettingsScreen from "../screens/main/SettingsScreen";
import NotificationsScreen from "../screens/main/NotificationsScreen";
import { useTheme } from "../theme/useTheme";

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  const token = useSelector((state: RootState) => state.auth.token);
  const { colors, typography } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.surface,
        },
        headerTintColor: colors.text,
        headerTitleStyle: {
          fontFamily: typography.fontFamily.bold,
          fontSize: 16,
        },
        headerShadowVisible: false,
      }}
    >
      {!token ? (
        <Stack.Screen
          name="Auth"
          component={AuthNavigator}
          options={{ headerShown: false }}
        />
      ) : (
        <>
          <Stack.Screen
            name="MainTabs"
            component={MainTabNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="ProductDetails"
            component={ProductDetailsScreen}
            options={{ title: "Product Details" }}
          />
          <Stack.Screen
            name="ProductReviews"
            component={ProductReviewsScreen}
            options={{ title: "Product Reviews" }}
          />
          <Stack.Screen
            name="Checkout"
            component={CheckoutScreen}
            options={{ title: "Checkout" }}
          />
          <Stack.Screen
            name="Payment"
            component={PaymentScreen}
            options={{ title: "Payment" }}
          />
          <Stack.Screen
            name="OrderDetails"
            component={OrderDetailsScreen}
            options={{ title: "Order Details" }}
          />
          <Stack.Screen
            name="OrderTracking"
            component={OrderTrackingScreen}
            options={{ title: "Order Tracking" }}
          />
          <Stack.Screen
            name="AddressList"
            component={AddressListScreen}
            options={{ title: "My Addresses" }}
          />
          <Stack.Screen
            name="AddEditAddress"
            component={AddEditAddressScreen}
            options={({ route }) => ({
              title: route.params?.addressId ? "Edit Address" : "Add Address",
            })}
          />
          <Stack.Screen
            name="Settings"
            component={SettingsScreen}
            options={{ title: "Settings" }}
          />
          <Stack.Screen
            name="Notifications"
            component={NotificationsScreen}
            options={{ title: "Notifications" }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}