import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import {
  register,
  restoreSession,
  signIn,
  signOut,
} from '@/features/auth/auth-service';

export const restoreAuthSession = createAsyncThunk(
  'auth/restoreSession',
  async () => restoreSession()
);

export const signOutUser = createAsyncThunk('auth/signOut', async () => signOut());

export const signInUser = createAsyncThunk(
  'auth/signIn',
  async (credentials, { rejectWithValue }) => {
    try {
      return await signIn(credentials);
    } catch (error) {
      return rejectWithValue({
        message: error?.message ?? 'Could not sign in. Please try again.',
        field: error?.field ?? null,
        fieldErrors: error?.fieldErrors ?? {},
      });
    }
  }
);

export const registerUser = createAsyncThunk(
  'auth/register',
  async (values, { rejectWithValue }) => {
    try {
      return await register(values);
    } catch (error) {
      return rejectWithValue({
        message: error?.message ?? 'Could not create your account. Please try again.',
        field: error?.field ?? null,
        fieldErrors: error?.fieldErrors ?? {},
      });
    }
  }
);

const initialState = {
  status: 'idle',
  error: null,
  fieldErrors: {},
  user: null,
  token: null,
  tokenType: null,
  isRestored: false,
  isSigningOut: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null;
      state.fieldErrors = {};
      if (state.status === 'failed') state.status = 'idle';
    },
    resetAuthState() {
      return { ...initialState, isRestored: true };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreAuthSession.pending, (state) => {
        state.isRestored = false;
      })
      .addCase(restoreAuthSession.fulfilled, (state, action) => {
        state.token = action.payload?.token ?? null;
        state.tokenType = action.payload?.tokenType ?? null;
        state.user = action.payload?.user ?? null;
        state.isRestored = true;
        state.status = 'idle';
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(restoreAuthSession.rejected, (state) => {
        state.token = null;
        state.tokenType = null;
        state.user = null;
        state.isRestored = true;
        state.status = 'idle';
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(signOutUser.pending, (state) => { state.isSigningOut = true; })
      .addCase(signOutUser.rejected, (state) => { state.isSigningOut = false; })
      .addCase(signOutUser.fulfilled, () => ({ ...initialState, isRestored: true }))
      .addCase(signInUser.pending, (state) => {
        state.status = 'loading';
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(signInUser.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.user = action.payload?.user ?? null;
        state.token = action.payload?.token ?? null;
        state.tokenType = action.payload?.tokenType ?? null;
        state.isRestored = true;
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(signInUser.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload?.message ?? 'Could not sign in. Please try again.';
        state.fieldErrors = action.payload?.fieldErrors ?? {};
      })
      .addCase(registerUser.pending, (state) => {
        state.status = 'loading';
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.user = action.payload?.user ?? null;
        state.token = null;
        state.tokenType = null;
        state.isRestored = true;
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload?.message ?? 'Could not create your account. Please try again.';
        state.fieldErrors = action.payload?.fieldErrors ?? {};
      });
  },
});

export const { clearAuthError, resetAuthState } = authSlice.actions;

export const selectAuthStatus = (state) => state.auth.status;
export const selectAuthError = (state) => state.auth.error;
export const selectAuthFieldErrors = (state) => state.auth.fieldErrors;
export const selectAuthUser = (state) => state.auth.user;
export const selectToken = (state) => state.auth.token;
export const selectTokenType = (state) => state.auth.tokenType;
export const selectIsRestored = (state) => state.auth.isRestored;
export const selectIsAuthenticated = (state) => Boolean(state.auth.token);
export const selectIsSigningOut = (state) => state.auth.isSigningOut;

export default authSlice.reducer;
