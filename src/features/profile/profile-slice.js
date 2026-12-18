import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { selectToken } from '@/features/auth/auth-slice';
import { changePassword, fetchProfile, updateProfile } from '@/features/profile/profile-service';

/** Stale profile data is shown immediately; refetch happens after this window. */
export const PROFILE_STALE_MS = 120_000;

function getToken(getState) {
  const token = selectToken(getState());

  if (!token) {
    const error = new Error('Your session has expired. Please sign in again.');
    error.fieldErrors = {};
    throw error;
  }

  return token;
}

function toFailure(error, fallbackMessage) {
  return {
    message: error?.message ?? fallbackMessage,
    fieldErrors: error?.fieldErrors ?? {},
  };
}

export const loadProfile = createAsyncThunk(
  'profile/load',
  async (_, { getState, rejectWithValue }) => {
    try {
      return await fetchProfile(getToken(getState));
    } catch (error) {
      return rejectWithValue(toFailure(error, 'Could not load your profile. Please try again.'));
    }
  }
);

export const saveProfile = createAsyncThunk(
  'profile/save',
  async (values, { getState, rejectWithValue }) => {
    try {
      return await updateProfile(getToken(getState), values);
    } catch (error) {
      return rejectWithValue(toFailure(error, 'Could not update your profile. Please try again.'));
    }
  }
);

export const updatePassword = createAsyncThunk(
  'profile/updatePassword',
  async (values, { getState, rejectWithValue }) => {
    try {
      return await changePassword(getToken(getState), values);
    } catch (error) {
      return rejectWithValue(
        toFailure(error, 'Could not update your password. Please try again.')
      );
    }
  }
);

const initialState = {
  status: 'idle',
  pendingAction: null,
  profile: null,
  message: null,
  error: null,
  fieldErrors: {},
  isLoaded: false,
  lastUpdated: null,
};

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    clearProfileError(state) {
      state.error = null;
      state.fieldErrors = {};
      if (state.status === 'failed') {
        state.status = 'idle';
        state.pendingAction = null;
      }
    },
    resetProfileState() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadProfile.pending, (state) => {
        state.status = 'loading';
        state.pendingAction = 'load';
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(loadProfile.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.pendingAction = null;
        state.profile = action.payload ?? null;
        state.isLoaded = true;
        state.lastUpdated = Date.now();
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(loadProfile.rejected, (state, action) => {
        state.status = 'failed';
        state.pendingAction = null;
        state.error = action.payload?.message ?? 'Could not load your profile. Please try again.';
        state.fieldErrors = action.payload?.fieldErrors ?? {};
      })
      .addCase(saveProfile.pending, (state) => {
        state.status = 'loading';
        state.pendingAction = 'save';
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(saveProfile.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.pendingAction = null;
        state.profile = action.payload ?? state.profile;
        state.isLoaded = true;
        state.lastUpdated = Date.now();
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(saveProfile.rejected, (state, action) => {
        state.status = 'failed';
        state.pendingAction = null;
        state.error = action.payload?.message ?? 'Could not update your profile. Please try again.';
        state.fieldErrors = action.payload?.fieldErrors ?? {};
      })
      .addCase(updatePassword.pending, (state) => {
        state.status = 'loading';
        state.pendingAction = 'password';
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(updatePassword.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.pendingAction = null;
        state.message = action.payload?.message ?? null;
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(updatePassword.rejected, (state, action) => {
        state.status = 'failed';
        state.pendingAction = null;
        state.error = action.payload?.message ?? 'Could not update your password. Please try again.';
        state.fieldErrors = action.payload?.fieldErrors ?? {};
      });
  },
});

export const { clearProfileError, resetProfileState } = profileSlice.actions;

export const selectProfileStatus = (state) => state.profile.status;
export const selectProfilePendingAction = (state) => state.profile.pendingAction;
export const selectProfile = (state) => state.profile.profile;
export const selectProfileMessage = (state) => state.profile.message;
export const selectProfileError = (state) => state.profile.error;
export const selectProfileFieldErrors = (state) => state.profile.fieldErrors;
export const selectProfileLoaded = (state) => state.profile.isLoaded;
export const selectProfileLastUpdated = (state) => state.profile.lastUpdated;
export const selectProfileHasData = (state) => Boolean(state.profile.profile);
export const selectIsInitialLoading = (state) =>
  state.profile.pendingAction === 'load' && !state.profile.profile;
export const selectIsRefreshing = (state) =>
  state.profile.pendingAction === 'load' && Boolean(state.profile.profile);

export default profileSlice.reducer;
