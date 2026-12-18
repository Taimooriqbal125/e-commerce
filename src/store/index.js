/**
 * Single Redux store for the app.
 *
 * Features own their slices; this file only assembles them. Keep components
 * reading through selectors instead of reaching into `state.auth` directly.
 */
import { configureStore } from '@reduxjs/toolkit';

import authReducer from '@/features/auth/auth-slice';
import passwordResetReducer from '@/features/auth/password-reset-slice';
import catalogReducer from '@/features/catalog/catalog-slice';
import cartReducer from '@/features/cart/cart-slice';
import orderReducer from '@/features/orders/order-slice';
import profileReducer from '@/features/profile/profile-slice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    passwordReset: passwordResetReducer,
    catalog: catalogReducer,
    cart: cartReducer,
    order: orderReducer,
    profile: profileReducer,
  },
});
