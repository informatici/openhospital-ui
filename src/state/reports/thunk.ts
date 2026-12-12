import { createAsyncThunk } from '@reduxjs/toolkit';
import { firstValueFrom, type Observable } from 'rxjs';
import type { ReportLauncherDTO } from '~/generated';
import { ReportsApi } from '~/generated';
import { customConfiguration } from '~/libraries/apiUtils/configuration';
import { wrapper } from '~/libraries/apiUtils/wrapper';
import {
	REPORT_MIME_TYPES,
	type ReportFormat,
	reportBytesToBlob,
} from '~/libraries/downloadUtils/reportDownloads';

const api = new ReportsApi(customConfiguration());

const readReport = async (
	request: () => Observable<Blob | string>,
	mimeType: string,
): Promise<Blob> =>
	await reportBytesToBlob(await firstValueFrom(wrapper(request)), mimeType);

const errorResponse = async (error: unknown): Promise<unknown> => {
	const response =
		error && typeof error === 'object' && 'response' in error
			? error.response
			: error;
	if (response instanceof Blob) {
		const body = await response.text();
		try {
			return JSON.parse(body);
		} catch {
			return body || response;
		}
	}
	return response;
};

export const getReports = createAsyncThunk(
	'reports/getReports',
	async (_, thunkApi) =>
		firstValueFrom(wrapper(() => api.getReportsList())).catch(async (error) =>
			thunkApi.rejectWithValue(await errorResponse(error)),
		),
);

export const launchStatisticReport = createAsyncThunk(
	'reports/launchStatisticReport',
	async (
		payload: { report: ReportLauncherDTO; format: ReportFormat },
		thunkApi,
	) => {
		try {
			return await readReport(
				() =>
					api.launchStatisticReport({
						reportLauncherDTO: payload.report,
						format: payload.format,
					}),
				REPORT_MIME_TYPES[payload.format],
			);
		} catch (error) {
			return thunkApi.rejectWithValue(await errorResponse(error));
		}
	},
);

export const downloadReportList = createAsyncThunk(
	'reports/downloadReportList',
	async (type: 'exams' | 'diseases', thunkApi) => {
		try {
			return await readReport(
				() =>
					type === 'exams'
						? api.printExamsListPdf()
						: api.printDiseasesListPdf(),
				'application/pdf',
			);
		} catch (error) {
			return thunkApi.rejectWithValue(await errorResponse(error));
		}
	},
);
