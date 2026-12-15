export type TActivityTransitionState = 'IDLE' | 'TO_PATIENT_EDITING';

export type IAdminSection =
	| 'wards'
	| 'diseases'
	| 'exams'
	| 'operations'
	| 'vaccines'
	| 'prices'
	| 'suppliers'
	| 'telemetry'
	| 'settings'
	| 'users'
	| 'types'
	| 'patientdata'
	| 'hospitalInfo';
