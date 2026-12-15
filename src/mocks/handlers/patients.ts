import patientDTO, { patientDTO2 } from '../fixtures/patientDTO';
import patientDTOOut from '../fixtures/patientDTOOut';
import { badRequest, http, noContent } from '../utils';

export const patients = [
	http.post('/patients', async ({ request, response }) => {
		const body = await request.json();
		return body.firstName === 'fail'
			? response.untyped(badRequest({ message: 'Fail to create patient' }))
			: response(201).json({ ...body, code: 1 });
	}),
	http.get('/patients/search', async ({ query, response }) => {
		const firstName = query.get('firstName');
		switch (firstName) {
			case 'empty':
				return response(200).json([]);
			case 'unexpected':
				return response(200).json([]);
			case 'fail':
				return response.untyped(
					badRequest({ message: 'Fail to search patients' }),
				);
			default:
				return response(200).json([
					patientDTO,
					patientDTO,
					patientDTO,
					patientDTO,
					patientDTO,
					patientDTO2,
				]);
		}
	}),
  http.get('/patients/search/{identifier}', async ({ params, response }) => {
    const identifier = params.identifier;
    switch (identifier) {
      case "1":
        return response(200).json([patientDTO]);
      case "2":
        return response(200).json([patientDTO2]);
      case "fail":
        return response.untyped(
          badRequest({ message: "Fail to search patients" }),
        );
      default:
        return response(200).json([patientDTO, patientDTO2]);
    }
  }),
  http.get('/patients/search/existing/{identifier}', async ({ response }) => {
    return response(200).json(false);
  }),
	http.get('/patients/{code}', async ({ params, response }) => {
		const code = params.code;
		switch (code) {
			case '1234561':
				return response.untyped(badRequest({ message: 'Fail to get patient' }));
			case '1234562':
				return response.untyped(noContent());
			case '1234563':
				return response(200).json({ ...patientDTOOut, code: +code });
			default:
				return response(200).json({ ...patientDTO, code: +code });
		}
	}),
  http.delete('/patients/{code}/personal-data', async ({ response }) =>
		response(200).json(true),
	),
	http.get('/patients/{code}/notes', async ({ response }) =>
		response(200).json([
			{ source: 'PATIENT', recordId: 1, text: 'Call the son' },
			{
				source: 'ADMISSION',
				recordId: 7,
				date: '2024-01-02T10:00:00',
				text: 'Lives alone',
			},
			{
				source: 'OPD_PRESCRIPTION',
				recordId: 9,
				date: '2024-01-03T09:00:00',
				text: 'Paracetamol',
			},
			{
				source: 'ANAMNESIS',
				recordId: 5,
				text: 'Penicillin',
				field: 'PAT_ALLERGY',
			},
		]),
	),
	http.put('/patients/{code}', async ({ params, response }) => {
		const code = params.code;
		switch (code) {
			case '1234561':
				return response.untyped(
					badRequest({ message: 'Fail to update patient' }),
				);
			case '1234562':
				return response.untyped(noContent());
			default:
				return response(200).json(patientDTO);
		}
	}),
];
