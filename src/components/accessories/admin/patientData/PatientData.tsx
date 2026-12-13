import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminActivityContent } from '~/components/activities/adminActivity';
import PatientSearchItem from '~/components/activities/searchPatientActivity/PatientSearchItem';
import { useAppDispatch } from '~/libraries/hooks/redux';
import { withPermission } from '~/libraries/permissionUtils/withPermission';
import warningIcon from '../../../../assets/warning-icon.png';
import {
	type PatientDTO,
	type PatientNoteDTO,
	PatientNoteDTOFieldEnum,
	PatientNoteDTOSourceEnum,
} from '../../../../generated';
import { renderDate } from '../../../../libraries/formatUtils/dataFormatting';
import {
	anonymizePatient,
	getPatient,
	getPatientNotes,
} from '../../../../state/patients';
import Button from '../../button/Button';
import ConfirmationDialog from '../../confirmationDialog/ConfirmationDialog';
import InfoBox from '../../infoBox/InfoBox';
import PatientPicker from '../../patientPicker/PatientPicker';
import classes from './PatientData.module.scss';

// one label for each source published by the API: a new source does not compile until it has its label
const NOTE_SOURCE_LABELS: Record<PatientNoteDTOSourceEnum, string> = {
	[PatientNoteDTOSourceEnum.Patient]: 'patient.anonymize.source.patient',
	[PatientNoteDTOSourceEnum.Admission]: 'patient.anonymize.source.admission',
	[PatientNoteDTOSourceEnum.Opd]: 'patient.anonymize.source.opd',
	[PatientNoteDTOSourceEnum.OpdPrescription]:
		'patient.anonymize.source.opdprescription',
	[PatientNoteDTOSourceEnum.Laboratory]: 'patient.anonymize.source.laboratory',
	[PatientNoteDTOSourceEnum.Therapy]: 'patient.anonymize.source.therapy',
	[PatientNoteDTOSourceEnum.Visit]: 'patient.anonymize.source.visit',
	[PatientNoteDTOSourceEnum.Examination]:
		'patient.anonymize.source.examination',
	[PatientNoteDTOSourceEnum.Anamnesis]: 'patient.anonymize.source.anamnesis',
	[PatientNoteDTOSourceEnum.Operation]: 'patient.anonymize.source.operation',
	[PatientNoteDTOSourceEnum.AdministrativeIssue]:
		'patient.anonymize.source.administrativeissue',
};

// the anamnesis has several note fields: one label for each
const NOTE_FIELD_LABELS: Record<PatientNoteDTOFieldEnum, string> = {
	[PatientNoteDTOFieldEnum.FamilyNote]: 'patient.anonymize.field.familynote',
	[PatientNoteDTOFieldEnum.PatClosedNote]:
		'patient.anonymize.field.patclosednote',
	[PatientNoteDTOFieldEnum.PatOpenNote]: 'patient.anonymize.field.patopennote',
	[PatientNoteDTOFieldEnum.PatSurgery]: 'patient.anonymize.field.patsurgery',
	[PatientNoteDTOFieldEnum.PatAllergy]: 'patient.anonymize.field.patallergy',
	[PatientNoteDTOFieldEnum.PatTherapy]: 'patient.anonymize.field.pattherapy',
	[PatientNoteDTOFieldEnum.PatMedicine]: 'patient.anonymize.field.patmedicine',
	[PatientNoteDTOFieldEnum.PatNote]: 'patient.anonymize.field.patnote',
	[PatientNoteDTOFieldEnum.PhyNutritionAbnormal]:
		'patient.anonymize.field.phynutritionabnormal',
	[PatientNoteDTOFieldEnum.PhyBowelAbnormal]:
		'patient.anonymize.field.phybowelabnormal',
	[PatientNoteDTOFieldEnum.PhyDiuresisAbnormal]:
		'patient.anonymize.field.phydiuresisabnormal',
	[PatientNoteDTOFieldEnum.PhyPeriodAbnormal]:
		'patient.anonymize.field.phyperiodabnormal',
	[PatientNoteDTOFieldEnum.PhyHrtAbnormal]:
		'patient.anonymize.field.phyhrtabnormal',
};

const PatientDataContent = () => {
	const { t } = useTranslation();
	const dispatch = useAppDispatch();
	const [patient, setPatient] = useState<PatientDTO>();
	const [confirmOpen, setConfirmOpen] = useState(false);
	const [anonymized, setAnonymized] = useState(false);
	const [error, setError] = useState<string>();
	const [notes, setNotes] = useState<PatientNoteDTO[]>([]);
	// the patient whose notes are awaited: an answer for a patient no longer selected is ignored
	const notesFor = useRef<number | undefined>(undefined);

	const selectPatient = (value?: PatientDTO) => {
		setPatient(value);
		setAnonymized(false);
		setError(undefined);
		setNotes([]);
		notesFor.current = value?.code;
		if (value?.code === undefined) {
			return;
		}
		const code = value.code;
		// the anonymization leaves the notes as they are: list them in the confirmation to be reviewed by hand
		dispatch(getPatientNotes({ code }))
			.unwrap()
			.then((loaded) => {
				if (notesFor.current === code) {
					setNotes(loaded);
				}
			})
			.catch(() => {
				if (notesFor.current === code) {
					setError(t('patient.anonymize.noteserror'));
				}
			});
	};

	const handleAnonymize = () => {
		const code = patient?.code;
		if (code === undefined) {
			return;
		}
		dispatch(anonymizePatient({ code }))
			.unwrap()
			.then(() => {
				setAnonymized(true);
				setError(undefined);
				setPatient((current) => current && { ...current, anonymized: true });
				// reload the overwritten data; the anonymization already succeeded, so a failure here is not reported
				dispatch(getPatient(String(code)))
					.unwrap()
					.then(setPatient)
					.catch(() => undefined);
			})
			.catch((e) => setError(e?.message || t('common.somethingwrong')))
			.finally(() => setConfirmOpen(false));
	};

	return (
		<AdminActivityContent title={t('nav.patientdata')}>
			<div className={classes.patientData} data-cy="patient-data">
				<PatientPicker
					fieldName="patient"
					fieldValue={patient?.code ?? 0}
					label={t('patient.anonymize.patient')}
					isValid={false}
					errorText=""
					enableFocus={false}
					onBlur={() => undefined}
					onChange={selectPatient}
				/>
				{patient && (
					<>
						<PatientSearchItem
							patient={patient}
							hideAdditionalInformation={true}
							getPatientSuccessCallback={() => undefined}
						/>
						{anonymized && (
							<InfoBox type="info" message={t('patient.anonymize.done')} />
						)}
						{!patient.anonymized && (
							<Button
								type="button"
								variant="contained"
								color="error"
								dataCy="anonymize-patient"
								onClick={() => setConfirmOpen(true)}
							>
								{t('patient.anonymize.button')}
							</Button>
						)}
						{!!error && <InfoBox type="error" message={error} />}
					</>
				)}
				<ConfirmationDialog
					isOpen={confirmOpen}
					title={t('patient.anonymize.title')}
					icon={warningIcon}
					info={
						<>
							{t('patient.anonymize.info')}
							{notes.length > 0 && (
								<div data-cy="patient-notes">
									<p>{t('patient.anonymize.notes')}</p>
									<ul>
										{notes.map((note) => (
											<li
												key={`${note.source}-${note.recordId}-${note.field ?? ''}-${note.text}`}
											>
												{note.source && t(NOTE_SOURCE_LABELS[note.source])}
												{note.field
													? ` – ${t(NOTE_FIELD_LABELS[note.field])}`
													: ''}
												{note.date ? ` ${renderDate(note.date)}` : ''}:{' '}
												{note.text}
											</li>
										))}
									</ul>
								</div>
							)}
						</>
					}
					primaryButtonLabel={t('patient.anonymize.button')}
					secondaryButtonLabel={t('common.cancel')}
					handlePrimaryButtonClick={handleAnonymize}
					handleSecondaryButtonClick={() => setConfirmOpen(false)}
				/>
			</div>
		</AdminActivityContent>
	);
};

export const PatientData =
	withPermission('patient.anonymize')(PatientDataContent);
