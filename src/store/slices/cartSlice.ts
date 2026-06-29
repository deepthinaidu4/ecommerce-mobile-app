import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface LocalCartItem {
  productId: string;
  variantId: string | null;
  quantity: number;
}

interface CartState {
  localItems: LocalCartItem[];
}

const initialState: CartState = {
  localItems: [],
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addToLocalCart: (state, action: PayloadAction<LocalCartItem>) => {
      const { productId, variantId, quantity } = action.payload;
      const existingIndex = state.localItems.findIndex(
        (item) => item.productId === productId && item.variantId === variantId
      );

      if (existingIndex > -1) {
        state.localItems[existingIndex].quantity += quantity;
      } else {
        state.localItems.push(action.payload);
      }
    },
    updateLocalCartQty: (
      state,
      action: PayloadAction<{ productId: string; variantId: string | null; quantity: number }>
    ) => {
      const { productId, variantId, quantity } = action.payload;
      const existingIndex = state.localItems.findIndex(
        (item) => item.productId === productId && item.variantId === variantId
      );

      if (existingIndex > -1) {
        if (quantity <= 0) {
          state.localItems.splice(existingIndex, 1);
        } else {
          state.localItems[existingIndex].quantity = quantity;
        }
      }
    },
    removeFromLocalCart: (
      state,
      action: PayloadAction<{ productId: string; variantId: string | null }>
    ) => {
      const { productId, variantId } = action.payload;
      state.localItems = state.localItems.filter(
        (item) => !(item.productId === productId && item.variantId === variantId)
      );
    },
    clearLocalCart: (state) => {
      state.localItems = [];
    },
  },
});

export const { addToLocalCart, updateLocalCartQty, removeFromLocalCart, clearLocalCart } =
  cartSlice.actions;

export default cartSlice.reducer;
