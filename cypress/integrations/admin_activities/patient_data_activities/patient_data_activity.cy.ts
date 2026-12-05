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
		cy.byId('patient_search').blur();
		cy.dataCy('patient-data').find('[data-cy="patient-search-item"]');
	});

	it('should cancel the anonymization', () => {
		cy.dataCy('anonymize-patient').click();
		cy.dataCy('dialog-info').contains('irreversibly anonymize');
		cy.dataCy('close-dialog').click();
		cy.dataCy('info-box').should('not.exist');
	});

	it('should anonymize the patient', () => {
		cy.dataCy('anonymize-patient').click();
		cy.dataCy('approve-dialog').click();
		cy.dataCy('info-box').contains('The patient has been anonymized.');
	});
});
