import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminActivityContent } from '~/components/activities/adminActivity';
import PatientSearchItem from '~/components/activities/searchPatientActivity/PatientSearchItem';
import { useAppDispatch } from '~/libraries/hooks/redux';
import { withPermission } from '~/libraries/permissionUtils/withPermission';
import warningIcon from '../../../../assets/warning-icon.png';
import type { PatientDTO } from '../../../../generated';
import { anonymizePatient, getPatient } from '../../../../state/patients';
import Button from '../../button/Button';
import ConfirmationDialog from '../../confirmationDialog/ConfirmationDialog';
import InfoBox from '../../infoBox/InfoBox';
import PatientPicker from '../../patientPicker/PatientPicker';
import classes from './PatientData.module.scss';

const PatientDataContent = () => {
	const { t } = useTranslation();
	const dispatch = useAppDispatch();
	const [patient, setPatient] = useState<PatientDTO>();
	const [confirmOpen, setConfirmOpen] = useState(false);
	const [anonymized, setAnonymized] = useState(false);
	const [error, setError] = useState<string>();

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
					onBlur={(_e, value) => {
						if (value?.code === patient?.code) {
							return;
						}
						setPatient(value?.code ? value : undefined);
						setAnonymized(false);
						setError(undefined);
					}}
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
					info={t('patient.anonymize.info')}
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
