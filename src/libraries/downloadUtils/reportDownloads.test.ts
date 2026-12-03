import { describe, expect, it } from 'vitest';
import { reportBytesToBlob } from './reportDownloads';

describe('reportBytesToBlob', () => {
	it('converts a base64 file response to a typed blob', async () => {
		const blob = await reportBytesToBlob('JVBERi0xLjQ=', 'application/pdf');

		expect(blob.type).toBe('application/pdf');
		expect(Array.from(new Uint8Array(await blob.arrayBuffer()))).toEqual([
			37, 80, 68, 70, 45, 49, 46, 52,
		]);
	});

	it('converts an encoded JSON blob response', async () => {
		const response = new Blob(['"JVBERi0xLjQ="'], {
			type: 'application/json',
		});
		const blob = await reportBytesToBlob(response, 'application/pdf');

		expect(blob.type).toBe('application/pdf');
		expect(new Uint8Array(await blob.arrayBuffer()).byteLength).toBe(8);
	});

	it('decodes base64 content returned with a binary content type', async () => {
		const response = new Blob(['JVBERi0xLjQ='], {
			type: 'application/pdf',
		});
		const blob = await reportBytesToBlob(response, 'application/pdf');

		expect(new TextDecoder().decode(await blob.arrayBuffer())).toBe('%PDF-1.4');
	});

	it('preserves a raw PDF blob response', async () => {
		const response = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
		const blob = await reportBytesToBlob(response, 'application/pdf');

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

	it('rejects JSON responses that do not contain encoded file data', async () => {
		const response = new Blob(['null'], { type: 'application/json' });

		await expect(
			reportBytesToBlob(response, 'application/pdf'),
		).rejects.toThrow('did not contain an encoded file');
	});
});
