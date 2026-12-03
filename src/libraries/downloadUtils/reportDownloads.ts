export type ReportFormat = 'pdf' | 'xlsx' | 'xls';

export const REPORT_MIME_TYPES: Record<ReportFormat, string> = {
	pdf: 'application/pdf',
	xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
	xls: 'application/vnd.ms-excel',
};

const base64ToBlob = (encodedBytes: string, mimeType: string): Blob => {
	const base64 = encodedBytes.replace(/^data:[^,]*;base64,/, '');
	if (!base64) {
		throw new Error('The reports API returned an empty file.');
	}
	const binary = atob(base64);
	const bytes = new Uint8Array(binary.length);

	for (let index = 0; index < binary.length; index++) {
		bytes[index] = binary.charCodeAt(index);
	}

	return new Blob([bytes], { type: mimeType });
};

const hasFileSignature = async (
	blob: Blob,
	mimeType: string,
): Promise<boolean> => {
	const bytes = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
	if (mimeType === 'application/pdf') {
		return new TextDecoder().decode(bytes).startsWith('%PDF-');
	}
	if (mimeType === REPORT_MIME_TYPES.xlsx) {
		return bytes[0] === 0x50 && bytes[1] === 0x4b;
	}
	if (mimeType === REPORT_MIME_TYPES.xls) {
		return (
			bytes[0] === 0xd0 &&
			bytes[1] === 0xcf &&
			bytes[2] === 0x11 &&
			bytes[3] === 0xe0
		);
	}
	return false;
};

export async function reportBytesToBlob(
	response: unknown,
	mimeType: string,
): Promise<Blob> {
	if (response == null) {
		throw new Error(
			'The reports API returned no file data. Check the endpoint response body.',
		);
	}

	if (response instanceof Blob) {
		if (response.size === 0) {
			throw new Error(
				'The reports API returned an empty file. Check the endpoint response body.',
			);
		}
		if (response.type === 'application/json') {
			const body = await response.text();
			let encodedBytes: unknown;
			try {
				encodedBytes = JSON.parse(body);
			} catch {
				return new Blob([response], { type: mimeType });
			}
			if (typeof encodedBytes !== 'string') {
				throw new Error(
					'The reports API response did not contain an encoded file.',
				);
			}
			return base64ToBlob(encodedBytes, mimeType);
		}

		if (await hasFileSignature(response, mimeType)) {
			return new Blob([response], { type: mimeType });
		}

		const body = (await response.text()).trim();
		if (/^[A-Za-z0-9+/]+={0,2}$/.test(body) && body.length % 4 === 0) {
			const decoded = base64ToBlob(body, mimeType);
			if (await hasFileSignature(decoded, mimeType)) {
				return decoded;
			}
		}
		return new Blob([response], { type: mimeType });
	}

	if (typeof response !== 'string') {
		throw new TypeError(
			`The reports API returned an unsupported file response (${typeof response}).`,
		);
	}

	return base64ToBlob(response, mimeType);
}

export function downloadReportBlob(
	blob: Blob,
	fileName: string,
	format: ReportFormat,
): void {
	const url = URL.createObjectURL(
		new Blob([blob], { type: REPORT_MIME_TYPES[format] }),
	);
	const link = document.createElement('a');
	link.href = url;
	link.download = `${fileName}.${format}`;
	document.body.appendChild(link);
	link.click();
	link.remove();
	window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
