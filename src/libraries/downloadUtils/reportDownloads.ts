export type ReportFormat = 'pdf' | 'xlsx' | 'xls';

export const REPORT_MIME_TYPES: Record<ReportFormat, string> = {
	pdf: 'application/pdf',
	xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
	xls: 'application/vnd.ms-excel',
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

	if (!(response instanceof Blob)) {
		throw new TypeError(
			`The reports API returned an unsupported file response (${typeof response}).`,
		);
	}

	if (response.size === 0) {
		throw new Error(
			'The reports API returned an empty file. Check the endpoint response body.',
		);
	}

	return new Blob([response], { type: mimeType });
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
