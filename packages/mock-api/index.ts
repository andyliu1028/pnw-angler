import { http, HttpResponse } from 'msw';
import { validateDate, validateError } from '../contracts';
import { fixtures, sampleDate } from './fixtures';

export { fixtures } from './fixtures';

function dated(request: Request) {
  const dates = new URL(request.url).searchParams.getAll('date');
  if (dates.length !== 1) return null;
  try {
    validateDate(dates[0]);
  } catch {
    return null;
  }
  return fixtures(dates[0]);
}

const headers = { 'X-PNW-Data': 'demo', 'Cache-Control': 'no-store' };
const failure = (status: number, error: string) => HttpResponse.json(validateError({ error }), { status, headers });

export const handlers = [
  http.get('*/api/v1/areas', () => HttpResponse.json(fixtures(sampleDate).areas, { headers })),
  http.get('*/api/v1/species', () => HttpResponse.json(fixtures(sampleDate).species, { headers })),
  http.get('*/api/v1/alerts', ({ request }) => {
    const sample = dated(request);
    return sample ? HttpResponse.json(sample.alerts, { headers }) : failure(400, 'Invalid date');
  }),
  http.get('*/api/v1/areas/:areaId/regulations', ({ request, params }) => {
    const sample = dated(request);
    if (!sample) return failure(400, 'Invalid date');
    const match = sample.regulations.find(rule => rule.areaId === params.areaId);
    return match ? HttpResponse.json(match, { headers }) : failure(404, 'Unknown area');
  }),
];
