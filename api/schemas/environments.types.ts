/**
 * KATA Framework - Type Facade: Project Environments Domain
 *
 * Real Bunkai "Project Environments" contract pulled from the generated
 * OpenAPI types (`api/openapi-types.ts`, refreshed via `bun run api:sync`).
 *
 * Bunkai environments model: environments belong to a project. Any
 * workspace member can list them (non-members get a silent empty list);
 * member-role (or higher) is required to add/rename/remove. Names are
 * trimmed, 1-50 chars, unique per project case-insensitively (409 on a
 * duplicate). Removal is blocked with 409 while any Run references the
 * environment.
 *
 * Consumed by: tests/components/api/EnvironmentApi.ts
 *
 * NOTE: this facade is the ONLY place allowed to import `@openapi` for
 * this domain. Components import the named types below from
 * `@schemas/environments.types`.
 */

import type { components, paths } from '@openapi';

// ============================================================================
// Endpoint Types - GET/POST /api/v1/projects/{id}/environments
// ============================================================================

type ListPath = paths['/api/v1/projects/{id}/environments']['get'];
type CreatePath = paths['/api/v1/projects/{id}/environments']['post'];

/** List-environments success (200): `{ environments: ProjectEnvironment[] }`. */
export type ProjectEnvironmentListResponse = ListPath['responses']['200']['content']['application/json'];

/** Create-environment request body: `{ name }` (1-50 chars, trimmed). */
export type ProjectEnvironmentCreateBody = CreatePath['requestBody']['content']['application/json'];

/** Create-environment success (201): `{ environment: ProjectEnvironment }`. */
export type ProjectEnvironmentCreateResponse = CreatePath['responses']['201']['content']['application/json'];

// ============================================================================
// Endpoint Types - PATCH/DELETE /api/v1/environments/{id}
// ============================================================================

type RenamePath = paths['/api/v1/environments/{id}']['patch'];
type DeletePath = paths['/api/v1/environments/{id}']['delete'];

/** Rename-environment request body: `{ name }` (same rules as create). */
export type ProjectEnvironmentRenameBody = RenamePath['requestBody']['content']['application/json'];

/** Rename-environment success (200): `{ environment: ProjectEnvironment }`. */
export type ProjectEnvironmentRenameResponse = RenamePath['responses']['200']['content']['application/json'];

/** Delete-environment success (200): `{ deleted: { id, deleted } }`. */
export type ProjectEnvironmentDeleteResponse = DeletePath['responses']['200']['content']['application/json'];

// ============================================================================
// Schema Types (from components.schemas)
// ============================================================================

/** A single environment row: `{ id, project_id, name, created_at }`. */
export type ProjectEnvironment = components['schemas']['ProjectEnvironment'];

/** Standard error envelope returned by 400/401/403/404/409/422 responses. */
export type ErrorEnvelope = components['schemas']['ErrorEnvelope'];
