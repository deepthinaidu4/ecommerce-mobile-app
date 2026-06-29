export type RootStackParamList = {
  Auth: undefined;
  MainTabs: undefined;
  ProductDetails: { productId: string };
  ProductReviews: { productId: string };
  Checkout: undefined;
  Payment: { orderId: string };
  OrderDetails: { orderId: string };
  OrderTracking: { orderId: string };
  AddressList: undefined;
  AddEditAddress: { addressId?: string };
  Settings: undefined;
  Notifications: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  ResetPassword: { token: string };
};

export type MainTabParamList = {
  HomeTab: undefined;
  SearchTab: undefined;
  CartTab: undefined;
  WishlistTab: undefined;
  ProfileTab: undefined;
};