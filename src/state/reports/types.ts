import type { ReportLauncherDTO } from '~/generated';
import type { ApiResponse } from '../types';

export type IReportsState = {
	reports: ApiResponse<ReportLauncherDTO[]>;
	download: ApiResponse<void>;
};
