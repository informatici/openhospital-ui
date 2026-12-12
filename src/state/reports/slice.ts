import { createSlice } from '@reduxjs/toolkit';
import { isEmpty } from 'lodash';
import { ApiResponse } from '../types';
import { initial } from './initial';
import * as thunks from './thunk';

export const reportSlice = createSlice({
	name: 'reports',
	initialState: initial,
	reducers: {
		downloadReset: (state) => {
			state.download = initial.download;
		},
	},
	extraReducers: (builder) =>
		builder
			// Get statistics reports list
			.addCase(thunks.getReports.pending, (state) => {
				state.reports = ApiResponse.loading();
			})
			.addCase(thunks.getReports.fulfilled, (state, action) => {
				state.reports = isEmpty(action.payload)
					? ApiResponse.empty()
					: ApiResponse.value(action.payload);
			})
			.addCase(thunks.getReports.rejected, (state, action) => {
				state.reports = ApiResponse.error(action.payload);
			})
			// Download statistics reports
			.addCase(thunks.launchStatisticReport.pending, (state) => {
				state.download = ApiResponse.loading();
			})
			.addCase(thunks.launchStatisticReport.fulfilled, (state) => {
				state.download = ApiResponse.value(undefined);
			})
			.addCase(thunks.launchStatisticReport.rejected, (state, action) => {
				state.download = ApiResponse.error(action.payload);
			})
			// Download exams-list | diseases-list reports
			.addCase(thunks.downloadReportList.pending, (state) => {
				state.download = ApiResponse.loading();
			})
			.addCase(thunks.downloadReportList.fulfilled, (state) => {
				state.download = ApiResponse.value(undefined);
			})
			.addCase(thunks.downloadReportList.rejected, (state, action) => {
				state.download = ApiResponse.error(action.payload);
			}),
});

export const { downloadReset } = reportSlice.actions;
