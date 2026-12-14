/// <reference types="cypress" />

describe('Reports activity', () => {
	beforeEach(() => {
		cy.authenticate('/reports');
	});

	it('loads and displays available statistical reports', () => {
		cy.dataCy('reports-list').contains('Reports');
		cy.dataCy('reports-table').find('thead th').should('have.length', 2);
		cy.dataCy('reports-table')
			.contains('Patients by month')
			.should('be.visible');
		cy.dataCy('reports-table')
			.contains('Patients by period')
			.should('be.visible');
	});

	it('paginates the reports list with ten reports per page', () => {
		cy.dataCy('reports-table')
			.find('tbody tr')
			.should('have.length', 10)
			.and('contain', 'Additional report 8');

		cy.dataCy('reports-table')
			.find('button[aria-label="Go to next page"]')
			.click();

		cy.dataCy('reports-table')
			.find('tbody tr')
			.should('have.length', 1)
			.and('contain', 'Additional report 1');
	});

	it('filters reports with a debounced autocomplete search', () => {
		cy.clock();
		cy.dataCy('reports-search').find('input').type('Patients by period');

		cy.dataCy('reports-table').find('tbody tr').should('have.length', 10);
		cy.tick(300);

		cy.dataCy('reports-table')
			.find('tbody tr')
			.should('have.length', 1)
			.and('contain', 'Patients by period');

		cy.dataCy('reports-search').find('input').clear();
		cy.tick(300);
		cy.dataCy('reports-table').find('tbody tr').should('have.length', 10);
	});

	it('allows launching reports with other user input parameters', () => {
		cy.intercept('POST', '**/reports/statistics*').as('launchStatistic');

		cy.dataCy('download-report-AdditionalReport9').click();
		cy.dataCy('report-download').should('be.enabled').click();

		cy.wait('@launchStatistic').then(({ request }) => {
			expect(request.body.fileName).to.equal('AdditionalReport9');
			expect(request.body.inputValues).to.be.undefined;
		});
	});

	it('launches a month/year report with the selected values and downloads it', () => {
		cy.intercept('POST', '**/reports/statistics*').as('launchStatistic');
		cy.window().then((window) =>
			cy
				.stub(window.URL, 'createObjectURL')
				.as('createObjectURL')
				.returns('blob:report'),
		);

		cy.dataCy('download-report-PatientsByMonth').click();
		cy.dataCy('report-month').find('input').type('2');
		cy.dataCy('report-year').find('input').type('2026');
		cy.dataCy('report-download').click();

		cy.wait('@launchStatistic').then(({ request }) => {
			expect(request.body).to.deep.include({
				folder: 'rpt_stat',
				fileName: 'PatientsByMonth',
			});
			expect(request.body.inputValues).to.deep.equal({
				month: 2,
				year: 2026,
			});
			expect(new URL(request.url).searchParams.get('format')).to.equal('pdf');
			expect(new URL(request.url).searchParams.get('lang')).to.equal('en');
		});
		cy.get('@createObjectURL').should('have.been.calledOnce');
		cy.dataCy('report-parameters-dialog').should('not.exist');
	});

	it('shows validation messages for an invalid month or year', () => {
		cy.dataCy('download-report-PatientsByMonth').click();

		cy.dataCy('report-month').find('input').type('13');
		cy.dataCy('report-month').contains('Enter a month between 1 and 12.');
		cy.dataCy('report-download').should('be.disabled');

		cy.dataCy('report-month').find('input').clear().type('2');
		cy.dataCy('report-year').find('input').type('1899');
		cy.dataCy('report-year').contains(
			'Enter a year greater than or equal to 1900.',
		);
		cy.dataCy('report-download').should('be.disabled');

		cy.dataCy('report-year').find('input').clear().type('2026');
		cy.dataCy('report-download').should('be.enabled');
	});

	it('sends date range parameters for a date-based report', () => {
		cy.intercept('POST', '**/reports/statistics*').as('launchStatistic');

		cy.dataCy('download-report-PatientsByPeriod').click();
		cy.dataCy('report-date-from').find('input').type('2026-01-01');
		cy.dataCy('report-date-to').find('input').type('2026-01-31');
		cy.dataCy('report-download').click();

		cy.wait('@launchStatistic')
			.its('request.body.inputValues')
			.should('deep.equal', {
				dateFrom: '2026-01-01',
				dateTo: '2026-01-31',
			});
	});

	it('clears a failed list download after leaving and returning', () => {
		cy.intercept('GET', '**/reports/exams-list*', {
			statusCode: 404,
			body: {
				status: 'NOT_FOUND',
				message: 'angal.stat.reporterror.msg',
				debugMessage: 'angal.stat.reporterror.msg',
			},
		}).as('failedExamsList');

		cy.dataCy('download-exams-list').click();
		cy.wait('@failedExamsList');
		cy.contains('Something went wrong during report generation').should(
			'be.visible',
		);

		cy.visit('/dashboard');
		cy.visit('/reports');
		cy.contains('Something went wrong during report generation').should(
			'not.exist',
		);
	});

	it('downloads the examinations and diseases lists from their respective endpoints', () => {
		cy.intercept('GET', '**/reports/exams-list*').as('examsList');
		cy.intercept('GET', '**/reports/diseases-list*').as('diseasesList');
		cy.window().then((window) =>
			cy
				.stub(window.URL, 'createObjectURL')
				.as('createObjectURL')
				.returns('blob:report'),
		);

		cy.dataCy('download-exams-list').click();
		cy.wait('@examsList').then(({ request }) => {
			expect(new URL(request.url).searchParams.get('lang')).to.equal('en');
		});
		cy.dataCy('download-diseases-list').click();
		cy.wait('@diseasesList').then(({ request }) => {
			expect(new URL(request.url).searchParams.get('lang')).to.equal('en');
		});
		cy.get('@createObjectURL').should('have.been.calledTwice');
	});

	it('uses the selected language when reloading reports', () => {
		cy.get('.langSwitcher select').select('en');
		cy.intercept('GET', '**/reports*').as('reportsReload');
		cy.get('.langSwitcher select').select('it');
		cy.wait('@reportsReload').then(({ request }) => {
			expect(new URL(request.url).searchParams.get('lang')).to.equal('it');
		});
	});
});
