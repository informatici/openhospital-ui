import { reportsDTO } from '../../src/mocks/fixtures/reportsDTO';
import { http, jsonResponse } from '../utils';

const pdfResponse = {
	statusCode: 200,
	headers: { 'content-type': 'application/json' },
	body: JSON.stringify('JVBERi0xLjQK'),
};

export const reports = [
	http.get('/reports', () => jsonResponse(reportsDTO)),
	http.post('/reports/statistics', () => pdfResponse),
	http.get('/reports/exams-list', () => pdfResponse),
	http.get('/reports/diseases-list', () => pdfResponse),
];
