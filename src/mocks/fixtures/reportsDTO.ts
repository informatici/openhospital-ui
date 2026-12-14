import type { ReportLauncherDTO } from '../../generated';

export const reportsDTO: ReportLauncherDTO[] = [
	{
		folder: 'rpt_stat',
		fileName: 'PatientsByMonth',
		title: 'Patients by month',
		userInputParameters: ['month', 'year'],
	},
	{
		folder: 'rpt_stat',
		fileName: 'PatientsByPeriod',
		title: 'Patients by period',
		userInputParameters: ['fromdate', 'todate'],
	},
	...Array.from({ length: 9 }, (_, index) => ({
		folder: 'rpt_stat',
		fileName: `AdditionalReport${index + 1}`,
		title: `Additional report ${index + 1}`,
		userInputParameters: index === 8 ? ['ward'] : [],
	})),
];
