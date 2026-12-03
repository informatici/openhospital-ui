import { ApiResponse } from '../types';
import type { IReportsState } from './types';

export const initial: IReportsState = {
	reports: new ApiResponse({ status: 'IDLE', data: [] }),
	download: new ApiResponse({ status: 'IDLE' }),
};
