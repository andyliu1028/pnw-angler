import Ajv2020, { type ValidateFunction } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import spec from './openapi.json';
import type { components, operations } from './generated';

export type { paths, operations } from './generated';
type Schemas = components['schemas'];
export type Area = Schemas['Area'];
export type Species = Schemas['Species'];
export type Alert = Schemas['Alert'];
export type Status = Schemas['Status'];
export type Rules = Schemas['Rules'];
export type ApiError = Schemas['Error'];
export const fishIdGuideV2MediaType = 'application/vnd.pnw-angler.fish-id-guide.v2+json';
export const fishIdGuideV3MediaType = 'application/vnd.pnw-angler.fish-id-guide.v3+json';
export const fishIdGuideV4MediaType = 'application/vnd.pnw-angler.fish-id-guide.v4+json';
const fishIdGuideAssetPattern = new RegExp(spec.components.schemas.FishIdGuidePhoto.properties.asset.pattern);

export function fishIdGuideImageMediaType(asset: string) {
  if (!fishIdGuideAssetPattern.test(asset)) return null;
  if (asset.endsWith('.jpg')) return 'image/jpeg';
  if (asset.endsWith('.png')) return 'image/png';
  return 'image/webp';
}

export type Payloads = {
  [K in keyof operations]: operations[K]['responses'][200]['content']['application/json'];
} & {
  fishIdGuideV2: operations['fishIdGuide']['responses'][200]['content'][typeof fishIdGuideV2MediaType];
  fishIdGuideV3: operations['fishIdGuide']['responses'][200]['content'][typeof fishIdGuideV3MediaType];
  fishIdGuideV4: operations['fishIdGuide']['responses'][200]['content'][typeof fishIdGuideV4MediaType];
};

const ajv = new Ajv2020({ strict: true, ownProperties: true });
addFormats(ajv, ['date', 'date-time', 'uri']);

// Only move the schema namespace. OpenAPI operation objects are not JSON Schema
// keywords, so compiling the entire document as a schema would defeat strict mode.
function schemaForAjv(schema: object) {
  return JSON.parse(JSON.stringify(schema, (key, value) => {
    if (key !== '$ref') return value;
    if (!value.startsWith('#/components/schemas/')) throw new Error('Expected a local schema reference');
    return value.replace('#/components/schemas/', '#/$defs/');
  }));
}

const $defs = schemaForAjv(spec.components.schemas);
const validators = new Map<string, ValidateFunction>();
for (const path of Object.values(spec.paths)) {
  for (const operation of ['get' in path ? path.get : undefined, 'post' in path ? path.post : undefined]) {
    if (!operation) continue;
    const schema = operation.responses[200].content['application/json'].schema;
    validators.set(operation.operationId, ajv.compile({ $defs, ...schemaForAjv(schema) }));
  }
}
const fishIdGuideResponseContent = spec.paths['/api/v1/fish-identification'].get.responses[200].content;
const versionedFishIdGuideMediaTypes = {
  fishIdGuideV2: fishIdGuideV2MediaType,
  fishIdGuideV3: fishIdGuideV3MediaType,
  fishIdGuideV4: fishIdGuideV4MediaType,
} as const;
for (const [key, mediaType] of Object.entries(versionedFishIdGuideMediaTypes)) {
  validators.set(key, ajv.compile({ $defs, ...schemaForAjv(fishIdGuideResponseContent[mediaType].schema) }));
}
const errorValidator = ajv.compile<ApiError>(spec.components.schemas.Error);

export function validate<K extends keyof Payloads>(key: K, data: unknown): Payloads[K] {
  const check = validators.get(key);
  if (!check || !check(data)) {
    // Avoid including response bodies or potentially sensitive values in logs.
    throw new Error('Invalid ' + key + ' response (' + (check?.errors?.[0]?.keyword ?? 'unrecognized') + ')');
  }
  return data as Payloads[K];
}

export function validateError(data: unknown): ApiError {
  if (!errorValidator(data)) throw new Error('Invalid API error response');
  return data;
}

const checkId = ajv.compile<string>(spec.components.schemas.Id);
const checkDate = ajv.compile<string>(spec.components.schemas.Date);
const checkWdfwSyncTime = ajv.compile<string>(spec.components.schemas.WdfwSyncTime);

export function parseWdfwSyncTime(value: unknown): number | null {
  if (!checkWdfwSyncTime(value)) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : null;
}

export function validateId(value: unknown): string {
  if (!checkId(value)) throw new Error('Invalid identifier');
  return value;
}

export function validateDate(value: unknown): string {
  if (!checkDate(value)) throw new Error('Invalid date');
  return value;
}
