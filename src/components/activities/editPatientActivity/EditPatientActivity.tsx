import { isEmpty } from 'lodash';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router';
import checkIcon from '../../../assets/check-icon.png';
import warningIcon from "../../../assets/warning-icon.png";
import { PATHS } from '../../../consts';
import type { PatientDTO } from '../../../generated';
import { updateFields } from '../../../libraries/formDataHandling/functions';
import { useAppDispatch, useAppSelector } from '../../../libraries/hooks/redux';
import { Permission } from '../../../libraries/permissionUtils/Permission';
import { scrollToElement } from '../../../libraries/uiUtils/scrollToElement';
import {
  getPatient,
  updatePatient,
  updatePatientReset,
  isPatientIdentifierPresent,
} from "../../../state/patients";
import AppHeader from '../../accessories/appHeader/AppHeader';
import ConfirmationDialog from '../../accessories/confirmationDialog/ConfirmationDialog';
import Footer from '../../accessories/footer/Footer';
import InfoBox from '../../accessories/infoBox/InfoBox';
import PatientDataForm from '../../accessories/patientDataForm/PatientDataForm';
import { initialFields } from '../newPatientActivity/consts';
import './styles.scss';
import type { TActivityTransitionState } from './types';

export const EditPatientActivity = () => {
	const dispatch = useAppDispatch();
	const { id } = useParams<{ id: string }>();
	const { t } = useTranslation();

	const { userCredentials, isLoading, hasSucceeded, hasFailed, patient } =
		useAppSelector((state) => ({
			userCredentials: state.main.authentication.data,
			isLoading: state.patients.updatePatient.status === 'LOADING',
			hasSucceeded: state.patients.updatePatient.status === 'SUCCESS',
			hasFailed: state.patients.updatePatient.status === 'FAIL',
			patient: state.patients.selectedPatient,
		}));

	const [isPatientIdentifierExist, setIsPatientIdentifierExist] = useState<boolean>(false);
	const [formValues, setFormValues] = useState<PatientDTO | null>(null);

	// Reset patient update state to avoid error displaying
	// in patient details activity.
	// See issue [OHCS-107](https://openhospital.atlassian.net/browse/OHCS-107)
	useEffect(() => {
		return () => {
			updatePatientReset();
		};
	}, []);

	useEffect(() => {
		if (isEmpty(patient.data) && patient.status === 'IDLE' && id) {
			dispatch(getPatient(id));
		}
	}, [patient, id, dispatch]);

	const breadcrumbMap = {
		[t('nav.patients')]: PATHS.patients,
		[t('nav.searchpatient')]: PATHS.patients_search,
		[t('nav.patientdashboard')]:
			`${PATHS.patients_details}/${patient.data?.code}`,
		[t('nav.editpatient')]:
			`${PATHS.patients_details}/${patient.data?.code}/edit`,
	};

	const errorMessage = useAppSelector(
		(state) =>
			state.patients.updatePatient.error?.message || t('common.somethingwrong'),
	) as string;

	const onSubmit = (updatePatientValues: PatientDTO) => {
		if (patient?.data?.identifier && patient?.data?.identifier === updatePatientValues.identifier) {
			handleUpdatePatient(updatePatientValues);
		} else {
			dispatch(
				isPatientIdentifierPresent(updatePatientValues.identifier ?? ""),
			).then((response) => {
				if (response.payload === true) {
					setIsPatientIdentifierExist(true);
					setFormValues(updatePatientValues);
				} else {
					handleUpdatePatient(updatePatientValues);
				}
			});
		}
	};

	const handleUpdatePatient = (updatePatientValues: PatientDTO) => {
		if (patient?.data?.code) {
			dispatch(
				updatePatient({
					code: patient?.data?.code,
					patientDTO: {
						...updatePatientValues,
						code: patient?.data?.code,
						allergies: patient.data?.allergies,
						anamnesis: patient.data?.anamnesis,
					},
				})
			);
		}
	};

	const [activityTransitionState, setActivityTransitionState] =
		useState<TActivityTransitionState>('IDLE');
	const [openConfirmationMessage, setOpenConfirmationMessage] =
		useState<boolean>(false);

	useEffect(() => {
		if (isEmpty(patient.data) && patient.status === 'IDLE') {
			dispatch(getPatient(id ?? ''));
		}
		if (patient) {
			console.log('patient', patient);
		}
	}, [dispatch, patient, id]);

	useEffect(() => {
		if (activityTransitionState === 'TO_PATIENT') {
			setShouldResetForm(true);
		} else if (activityTransitionState === 'TO_KEEP_EDITING') {
			setOpenConfirmationMessage(false);
			setIsPatientIdentifierExist(false);
			setActivityTransitionState('IDLE');
		}
	}, [activityTransitionState]);

	useEffect(() => {
		setOpenConfirmationMessage(hasSucceeded);
	}, [hasSucceeded]);

	useEffect(() => {
		if (hasSucceeded) {
			setFormValues(null);
		}
	}, [hasSucceeded]);

	const infoBoxRef = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (hasFailed) {
			scrollToElement(infoBoxRef.current);
		}
	}, [hasFailed]);

	const [shouldResetForm, setShouldResetForm] = useState(false);

	const resetFormCallback = () => {
		setShouldResetForm(false);
		setActivityTransitionState('IDLE');
		scrollToElement(null);
		setOpenConfirmationMessage(false);
	};

	switch (activityTransitionState) {
		case 'TO_DASHBOARD':
			return <Navigate to={`${PATHS.patients}`} replace />;
		case 'TO_PATIENT':
			return <Navigate to={`${PATHS.patients_details}/${id}`} replace />;
		default:
			return (
				<div data-cy="edit-patient" className="editPatient">
					<AppHeader
						userCredentials={userCredentials}
						breadcrumbMap={breadcrumbMap}
					/>
					<div className="editPatient__background">
						<div className="editPatient__content">
							<div className="editPatient__title">
								{`${t('nav.editpatient')}: ${patient.data?.firstName} ${
									patient.data?.secondName
								}`}
							</div>
							<Permission require={'patients.update'}>
								<PatientDataForm
									fields={updateFields(initialFields, patient?.data)}
									profilePicture={patient.data?.blobPhoto}
									onSubmit={onSubmit}
									submitButtonLabel={t('common.save')}
									resetButtonLabel={t('common.reset')}
									isLoading={isLoading}
									shouldResetForm={shouldResetForm}
									resetFormCallback={resetFormCallback}
									mode={'edit'}
								/>
								<div ref={infoBoxRef}>
									{hasFailed && <InfoBox type="error" message={errorMessage} />}
								</div>
								<ConfirmationDialog
									isOpen={openConfirmationMessage}
									title={t('common.titleedited')}
									icon={checkIcon}
									info={t('common.patienteditsuccessfull')}
									primaryButtonLabel={t('common.patient')}
									secondaryButtonLabel={t('common.keepediting')}
									handlePrimaryButtonClick={() =>
										setActivityTransitionState('TO_PATIENT')
									}
									handleSecondaryButtonClick={() =>
										setActivityTransitionState('TO_KEEP_EDITING')
									}
								/>
								<ConfirmationDialog
									isOpen={isPatientIdentifierExist}
									title={t('common.existingidentifier')}
									icon={warningIcon}
									info={t('common.identifierallreadyused')}
									primaryButtonLabel={t('common.submit')}
									secondaryButtonLabel={t('common.discard')}
									handlePrimaryButtonClick={() => {
											if (formValues) {
												handleUpdatePatient(formValues);
											}
											setIsPatientIdentifierExist(false);
										}
									}
									handleSecondaryButtonClick={() => 
										setIsPatientIdentifierExist(false)
									}
								/>
							</Permission>
						</div>
					</div>
					<Footer />
				</div>
			);
	}
};

export default EditPatientActivity;
