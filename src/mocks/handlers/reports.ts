import { HttpResponse } from 'msw';
import type { ReportFormat } from '~/libraries/downloadUtils/reportDownloads';
import { reportsDTO } from '../fixtures/reportsDTO';
import { http } from '../utils';

const PDF_BYTES = '%PDF-1.4';

export const reports = [
	http.get('/reports', async ({ response }) => {
		return response(200).json(reportsDTO);
	}),
	http.post('/reports/statistics', async ({ request, query, response }) => {
		const format = (query.get('format') ?? 'pdf') as ReportFormat;
		const contentType =
			format === 'xlsx'
				? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
				: format === 'xls'
					? 'application/vnd.ms-excel'
					: 'application/pdf';
		await request.json();
		return response.untyped(
			HttpResponse.text(PDF_BYTES, {
				headers: { 'content-type': contentType },
			}),
		);
	}),
	http.get('/reports/exams-list', async ({ response }) => {
		return response.untyped(
			HttpResponse.text(PDF_BYTES, {
				headers: { 'content-type': 'application/pdf' },
			}),
		);
	}),
	http.get('/reports/diseases-list', async ({ response }) => {
		return response.untyped(
			HttpResponse.text(PDF_BYTES, {
				headers: { 'content-type': 'application/pdf' },
			}),
		);
	}),
];
