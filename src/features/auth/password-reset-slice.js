import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { requestPasswordReset, resetPassword } from '@/features/auth/auth-service';

function toFailure(error, fallbackMessage) {
  return {
    message: error?.message ?? fallbackMessage,
    field: error?.field ?? null,
    fieldErrors: error?.fieldErrors ?? {},
  };
}

export const sendResetCode = createAsyncThunk(
  'passwordReset/sendCode',
  async ({ email }, { rejectWithValue }) => {
    try {
      return await requestPasswordReset({ email });
    } catch (error) {
      return rejectWithValue(toFailure(error, 'Could not send the reset code. Please try again.'));
    }
  }
);

export const confirmPasswordReset = createAsyncThunk(
  'passwordReset/confirm',
  async (values, { rejectWithValue }) => {
    try {
      return await resetPassword(values);
    } catch (error) {
      return rejectWithValue(toFailure(error, 'Could not reset your password. Please try again.'));
    }
  }
);

const initialState = {
  status: 'idle',
  error: null,
  fieldErrors: {},
  email: null,
  message: null,
};

const passwordResetSlice = createSlice({
  name: 'passwordReset',
  initialState,
  reducers: {
    clearPasswordResetError(state) {
      state.error = null;
      state.fieldErrors = {};
      if (state.status === 'failed') state.status = 'idle';
    },
    resetPasswordResetState() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendResetCode.pending, (state, action) => {
        state.status = 'loading';
        state.error = null;
        state.fieldErrors = {};
        state.message = null;
        const email = action.meta.arg?.email;
        state.email = typeof email === 'string' ? email.trim().toLowerCase() : null;
      })
      .addCase(sendResetCode.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.message = action.payload?.message ?? null;
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(sendResetCode.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload?.message ?? 'Could not send the reset code. Please try again.';
        state.fieldErrors = action.payload?.fieldErrors ?? {};
      })
      .addCase(confirmPasswordReset.pending, (state) => {
        state.status = 'loading';
        state.error = null;
        state.fieldErrors = {};
        state.message = null;
      })
      .addCase(confirmPasswordReset.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.message = action.payload?.message ?? null;
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(confirmPasswordReset.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload?.message ?? 'Could not reset your password. Please try again.';
        state.fieldErrors = action.payload?.fieldErrors ?? {};
      });
  },
});

export const { clearPasswordResetError, resetPasswordResetState } = passwordResetSlice.actions;

export const selectPasswordResetStatus = (state) => state.passwordReset.status;
export const selectPasswordResetError = (state) => state.passwordReset.error;
export const selectPasswordResetFieldErrors = (state) => state.passwordReset.fieldErrors;
export const selectPasswordResetEmail = (state) => state.passwordReset.email;
export const selectPasswordResetMessage = (state) => state.passwordReset.message;

export default passwordResetSlice.reducer;
