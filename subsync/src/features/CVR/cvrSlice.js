import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { cvrService } from './services/cvrService';

export const fetchCvrVisits = createAsyncThunk(
  'cvr/fetchVisits',
  async (params, { rejectWithValue }) => {
    try {
      return await cvrService.getVisits(params);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const fetchCvrStats = createAsyncThunk(
  'cvr/fetchStats',
  async (_, { rejectWithValue }) => {
    try {
      return await cvrService.getStats();
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const fetchCvrUsers = createAsyncThunk(
  'cvr/fetchUsers',
  async (_, { rejectWithValue }) => {
    try {
      return await cvrService.getUsers();
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const fetchCvrActions = createAsyncThunk(
  'cvr/fetchActions',
  async (params, { rejectWithValue }) => {
    try {
      return await cvrService.getFollowUpActions(params);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

const cvrSlice = createSlice({
  name: 'cvr',
  initialState: {
    visits: [],
    pagination: { total: 0, page: 1, limit: 20, totalPages: 1 },
    stats: null,
    users: [],
    actions: [],
    loading: false,
    actionsLoading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCvrVisits.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCvrVisits.fulfilled, (state, action) => {
        state.loading = false;
        state.visits = action.payload?.data || [];
        if (action.payload?.pagination) {
          state.pagination = action.payload.pagination;
        }
      })
      .addCase(fetchCvrVisits.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchCvrStats.fulfilled, (state, action) => {
        state.stats = action.payload?.data || null;
      })
      .addCase(fetchCvrUsers.fulfilled, (state, action) => {
        state.users = action.payload?.data || [];
      })
      .addCase(fetchCvrActions.pending, (state) => {
        state.actionsLoading = true;
      })
      .addCase(fetchCvrActions.fulfilled, (state, action) => {
        state.actionsLoading = false;
        state.actions = action.payload?.data || [];
      })
      .addCase(fetchCvrActions.rejected, (state) => {
        state.actionsLoading = false;
      });
  },
});

export default cvrSlice.reducer;
