import { describe, expect, it } from 'vitest';
import { reportBytesToBlob } from './reportDownloads';

describe('reportBytesToBlob', () => {
	it('preserves a raw PDF blob response', async () => {
		const response = new Blob(['%PDF-1.4'], {
			type: 'application/pdf',
		});
		const blob = await reportBytesToBlob(response, 'application/pdf');

		expect(blob.type).toBe('application/pdf');
		expect(await blob.text()).toBe('%PDF-1.4');
	});

	it('reports a clear error for a null response body', async () => {
		await expect(reportBytesToBlob(null, 'application/pdf')).rejects.toThrow(
			'returned no file data',
		);
	});

	it('reports a clear error for a zero-byte file response', async () => {
		await expect(
			reportBytesToBlob(new Blob(), 'application/pdf'),
		).rejects.toThrow('returned an empty file');
	});
});
