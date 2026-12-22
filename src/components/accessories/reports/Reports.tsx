import { Download } from '@mui/icons-material';
import {
	Alert,
	Autocomplete,
	Box,
	Button,
	CircularProgress,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	FormControl,
	InputLabel,
	MenuItem,
	Select,
	TextField,
} from '@mui/material';
import { debounce } from 'lodash';
import { type FC, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Table from '~/components/accessories/table/Table';
import type { ReportInputValuesDTO, ReportLauncherDTO } from '~/generated';
import type { ReportFormat } from '~/libraries/downloadUtils/reportDownloads';
import { downloadReportBlob } from '~/libraries/downloadUtils/reportDownloads';
import { useAppDispatch, useAppSelector } from '~/libraries/hooks/redux';
import {
	downloadReportList,
	downloadReset,
	getReports,
	launchStatisticReport,
} from '~/state/reports';
import './styles.scss';

type ParameterName = 'dateFrom' | 'dateTo' | 'month' | 'year';
type ReportParameters = Partial<Record<ParameterName, string>>;

const parameterNames = (report: ReportLauncherDTO): Set<string> =>
	new Set(
		(report.userInputParameters ?? []).map((parameter) =>
			parameter.toLowerCase(),
		),
	);

const hasParameter = (parameters: Set<string>, ...names: string[]) =>
	names.some((name) => parameters.has(name));

const getErrorMessage = (error: unknown, fallback: string): string => {
	if (typeof error === 'string') return error;
	if (error && typeof error === 'object' && 'message' in error) {
		const message = error.message;
		if (typeof message === 'string' && message.length > 0) return message;
	}
	return fallback;
};

const reportFileName = (report: ReportLauncherDTO) =>
	(report.fileName ?? report.title ?? 'report').replace(/[\\/:*?"<>|]/g, '_');

export const Reports: FC = () => {
	const { t, i18n } = useTranslation();
	const language = (i18n.resolvedLanguage ?? i18n.language ?? 'en').split(
		'-',
	)[0];
	const dispatch = useAppDispatch();
	const reportsState = useAppSelector((state) => state.reports.reports);
	const downloadState = useAppSelector((state) => state.reports.download);
	const reports = reportsState.data ?? [];
	const [selectedReport, setSelectedReport] = useState<ReportLauncherDTO>();
	const [parameters, setParameters] = useState<ReportParameters>({});
	const [format, setFormat] = useState<ReportFormat>('pdf');
	const [downloadError, setDownloadError] = useState<string>();
	const [searchInput, setSearchInput] = useState('');
	const [reportSearch, setReportSearch] = useState('');
	const updateReportSearch = useMemo(
		() => debounce((value: string) => setReportSearch(value), 300),
		[],
	);

	useEffect(() => {
		dispatch(downloadReset());
		dispatch(getReports(language));
	}, [dispatch, language]);

	useEffect(
		() => () => {
			updateReportSearch.cancel();
		},
		[updateReportSearch],
	);

	const selectedParameters = useMemo(
		() => (selectedReport ? parameterNames(selectedReport) : new Set<string>()),
		[selectedReport],
	);

	const needsDateFrom = hasParameter(
		selectedParameters,
		'datefrom',
		'fromdate',
	);
	const needsDateTo = hasParameter(selectedParameters, 'dateto', 'todate');
	const needsMonth = hasParameter(selectedParameters, 'month');
	const needsYear = hasParameter(selectedParameters, 'year');
	const hasParameters = needsDateFrom || needsDateTo || needsMonth || needsYear;

	const isMonthInvalid =
		needsMonth &&
		!!parameters.month &&
		(!Number.isInteger(Number(parameters.month)) ||
			Number(parameters.month) < 1 ||
			Number(parameters.month) > 12);
	const isYearInvalid =
		needsYear &&
		!!parameters.year &&
		(!Number.isInteger(Number(parameters.year)) ||
			Number(parameters.year) < 1900);
	const isParametersValid =
		!isMonthInvalid &&
		!isYearInvalid &&
		(!needsDateFrom || !!parameters.dateFrom) &&
		(!needsDateTo || !!parameters.dateTo) &&
		(!needsMonth ||
			(Number.isInteger(Number(parameters.month)) &&
				Number(parameters.month) >= 1 &&
				Number(parameters.month) <= 12)) &&
		(!needsYear ||
			(Number.isInteger(Number(parameters.year)) &&
				Number(parameters.year) >= 1900)) &&
		(!parameters.dateFrom ||
			!parameters.dateTo ||
			parameters.dateFrom <= parameters.dateTo);

	const handleDialogClose = () => {
		setSelectedReport(undefined);
		setParameters({});
		setDownloadError(undefined);
		dispatch(downloadReset());
	};

	const saveDownload = (
		blob: Blob,
		fileName: string,
		selectedFormat: ReportFormat,
	) => {
		try {
			downloadReportBlob(blob, fileName, selectedFormat);
			setDownloadError(undefined);
		} catch (error) {
			setDownloadError(t(getErrorMessage(error, 'reports.errors.download')));
		}
	};

	const handleListDownload = async (type: 'exams' | 'diseases') => {
		setDownloadError(undefined);
		dispatch(downloadReset());
		const result = await dispatch(downloadReportList({ type, lang: language }));
		if (downloadReportList.fulfilled.match(result)) {
			saveDownload(result.payload, `${type}-list`, 'pdf');
		}
	};

	const handleStatisticDownload = async () => {
		if (!selectedReport || !isParametersValid) return;

		const inputValues: ReportInputValuesDTO = {
			...(parameters.dateFrom ? { dateFrom: parameters.dateFrom } : {}),
			...(parameters.dateTo ? { dateTo: parameters.dateTo } : {}),
			...(parameters.month ? { month: Number(parameters.month) } : {}),
			...(parameters.year ? { year: Number(parameters.year) } : {}),
		};
		const report: ReportLauncherDTO = {
			...selectedReport,
			...(hasParameters ? { inputValues } : {}),
		};
		const result = await dispatch(
			launchStatisticReport({ report, format, lang: language }),
		);
		if (launchStatisticReport.fulfilled.match(result)) {
			saveDownload(result.payload, reportFileName(selectedReport), format);
			handleDialogClose();
		}
	};

	const setParameter = (name: ParameterName, value: string) => {
		setParameters((previous) => ({ ...previous, [name]: value }));
	};

	const reportRows = reports.map((report, index) => ({
		reportKey: `${report.folder ?? ''}-${report.fileName ?? index}-${index}`,
		name: report.title ?? report.fileName ?? '',
		searchText: `${report.title ?? ''} ${report.fileName ?? ''}`.toLowerCase(),
		actions: (
			<Button
				variant="contained"
				startIcon={<Download />}
				onClick={() => {
					setSelectedReport(report);
					setParameters({});
					setFormat('pdf');
					setDownloadError(undefined);
					dispatch(downloadReset());
				}}
				disabled={downloadState.isLoading}
				data-cy={`download-report-${report.fileName ?? index}`}
			>
				{t('reports.download')}
			</Button>
		),
	}));
	const searchTerm = reportSearch.trim().toLowerCase();
	const filteredReportRows = reportRows.filter((report) =>
		report.searchText.includes(searchTerm),
	);
	const reportSearchOptions = [
		...new Set(reportRows.map((report) => report.name).filter(Boolean)),
	];

	return (
		<section className="reports" data-cy="reports-list">
			<h2>{t('reports.title')}</h2>
			<p>{t('reports.description')}</p>

			{!selectedReport && downloadError && (
				<Alert severity="error">{downloadError}</Alert>
			)}
			{!selectedReport && downloadState.hasFailed && (
				<Alert severity="error">
					{t(getErrorMessage(downloadState.error, 'reports.errors.download'))}
				</Alert>
			)}
			{reportsState.hasFailed && (
				<Alert severity="error">
					{t(getErrorMessage(reportsState.error, 'reports.errors.load'))}
				</Alert>
			)}

			<h3>{t('reports.listsTitle')}</h3>
			<div className="reports__listDownloads">
				<Button
					variant="outlined"
					startIcon={<Download />}
					onClick={() => handleListDownload('exams')}
					disabled={downloadState.isLoading}
					data-cy="download-exams-list"
				>
					{t('reports.examsList')}
				</Button>
				<Button
					variant="outlined"
					startIcon={<Download />}
					onClick={() => handleListDownload('diseases')}
					disabled={downloadState.isLoading}
					data-cy="download-diseases-list"
				>
					{t('reports.diseasesList')}
				</Button>
			</div>

			<h3>{t('reports.statisticsTitle')}</h3>
			{reportsState.isLoading ? (
				<Box className="reports__loader">
					<CircularProgress size={28} />
				</Box>
			) : reports.length === 0 ? (
				<p data-cy="reports-empty">{t('reports.noReports')}</p>
			) : (
				<>
					<Autocomplete
						open={false}
						className="reports__search"
						data-cy="reports-search"
						freeSolo
						options={reportSearchOptions}
						inputValue={searchInput}
						onInputChange={(_event, value) => {
							setSearchInput(value);
							updateReportSearch(value);
						}}
						renderInput={(params) => (
							<TextField {...params} label={t('reports.search')} size="small" />
						)}
					/>
					{filteredReportRows.length === 0 ? (
						<p data-cy="reports-no-search-results">
							{t('reports.noSearchResults')}
						</p>
					) : (
						<div data-cy="reports-table">
							<Table
								key={searchTerm}
								rowData={filteredReportRows}
								tableHeader={['name', 'actions']}
								labelData={{
									name: t('reports.columns.name'),
									actions: t('reports.columns.actions'),
								}}
								columnsOrder={['name']}
								initialOrderBy="name"
								rowsPerPage={10}
								rowKey="reportKey"
								showEmptyCell={false}
							/>
						</div>
					)}
				</>
			)}

			<Dialog
				open={!!selectedReport}
				onClose={handleDialogClose}
				fullWidth
				maxWidth="sm"
				data-cy="report-parameters-dialog"
			>
				<DialogTitle>
					{selectedReport?.title ?? selectedReport?.fileName}
				</DialogTitle>
				{downloadState.hasFailed && (
					<Alert severity="error">
						{t(getErrorMessage(downloadState.error, 'reports.errors.download'))}
					</Alert>
				)}
				{downloadError && <Alert severity="error">{downloadError}</Alert>}
				<DialogContent
					className="reports__parameters"
					sx={{
						paddingTop: '10px !important',
						display: 'flex',
						gap: '10px',
					}}
				>
					{hasParameters ? (
						<>
							{needsDateFrom && (
								<TextField
									label={t('reports.parameters.dateFrom')}
									type="date"
									value={parameters.dateFrom ?? ''}
									onChange={(event) =>
										setParameter('dateFrom', event.target.value)
									}
									InputLabelProps={{ shrink: true }}
									required
									fullWidth
									data-cy="report-date-from"
								/>
							)}
							{needsDateTo && (
								<TextField
									label={t('reports.parameters.dateTo')}
									type="date"
									value={parameters.dateTo ?? ''}
									onChange={(event) =>
										setParameter('dateTo', event.target.value)
									}
									InputLabelProps={{ shrink: true }}
									error={
										!!parameters.dateFrom &&
										!!parameters.dateTo &&
										parameters.dateFrom > parameters.dateTo
									}
									helperText={
										parameters.dateFrom &&
										parameters.dateTo &&
										parameters.dateFrom > parameters.dateTo
											? t('reports.errors.invalidDateRange')
											: undefined
									}
									required
									fullWidth
									data-cy="report-date-to"
								/>
							)}
							{needsMonth && (
								<TextField
									label={t('reports.parameters.month')}
									type="number"
									value={parameters.month ?? ''}
									onChange={(event) =>
										setParameter('month', event.target.value)
									}
									slotProps={{ htmlInput: { min: 1, max: 12 } }}
									error={isMonthInvalid}
									helperText={
										isMonthInvalid
											? t('reports.errors.invalidMonth')
											: undefined
									}
									required
									fullWidth
									data-cy="report-month"
								/>
							)}
							{needsYear && (
								<TextField
									label={t('reports.parameters.year')}
									type="number"
									value={parameters.year ?? ''}
									onChange={(event) => setParameter('year', event.target.value)}
									slotProps={{ htmlInput: { min: 1900, max: 9999 } }}
									error={isYearInvalid}
									helperText={
										isYearInvalid ? t('reports.errors.invalidYear') : undefined
									}
									required
									fullWidth
									data-cy="report-year"
								/>
							)}
						</>
					) : (
						<p>{t('reports.parameters.none')}</p>
					)}
					<FormControl fullWidth>
						<InputLabel id="report-format-label">
							{t('reports.parameters.format')}
						</InputLabel>
						<Select
							labelId="report-format-label"
							label={t('reports.parameters.format')}
							value={format}
							onChange={(event) =>
								setFormat(event.target.value as ReportFormat)
							}
							data-cy="report-format"
						>
							<MenuItem value="pdf">PDF</MenuItem>
							<MenuItem value="xlsx">XLSX</MenuItem>
							<MenuItem value="xls">XLS</MenuItem>
						</Select>
					</FormControl>
				</DialogContent>
				<DialogActions>
					<Button onClick={handleDialogClose} data-cy="report-cancel">
						{t('common.cancel')}
					</Button>
					<Button
						variant="contained"
						onClick={handleStatisticDownload}
						disabled={!isParametersValid || downloadState.isLoading}
						data-cy="report-download"
					>
						{downloadState.isLoading ? (
							<CircularProgress size={20} />
						) : (
							t('reports.download')
						)}
					</Button>
				</DialogActions>
			</Dialog>
		</section>
	);
};

export default Reports;
