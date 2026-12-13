/// <reference types="cypress" />

const PATIENT_DATA_START_PATH = '/admin/patientdata';

describe('Patient Data Activity specs', () => {
	it('should render the ui', () => {
		cy.authenticate(PATIENT_DATA_START_PATH);
		cy.dataCy('activity-title').contains('Patient Data');
	});

	it('should select a patient', () => {
		cy.byId('patient_search').trigger('mousedown');
		cy.get('.patientSearchForm').submit();
		cy.dataCy('patient-search-item').first().click();
		cy.dataCy('patient-data').find('[data-cy="patient-search-item"]');
	});

	it('should cancel the anonymization', () => {
		cy.dataCy('anonymize-patient').click();
		cy.dataCy('dialog-info').contains('irreversibly anonymize');
		cy.dataCy('patient-notes').contains('Patient: Call the son');
		cy.dataCy('patient-notes').contains('Admission 02/01/2024: Lives alone');
		cy.dataCy('patient-notes').contains(
			'OPD prescription 03/01/2024: Paracetamol',
		);
		cy.dataCy('patient-notes').contains('Anamnesis – Allergies: Penicillin');
		cy.dataCy('close-dialog').click();
		cy.dataCy('info-box').should('not.exist');
	});

	it('should anonymize the patient', () => {
		cy.dataCy('anonymize-patient').click();
		cy.dataCy('approve-dialog').click();
		cy.dataCy('info-box').contains('The patient has been anonymized.');
	});
});
