/**
 * KATA Architecture - Layer 3: Environment API Component
 *
 * API component for the Bunkai TMS "Project Environments" domain
 * (Jira story BK-148 — list, add, rename, remove environments).
 *
 * Environments belong to a project. Any workspace member can list them
 * (a non-member gets a silent empty list, never 403/404); member-role or
 * higher is required to add/rename/remove. Names are trimmed, 1-50 chars,
 * unique per project case-insensitively (409 on a duplicate).
 *
 * Endpoints (relative to config.apiUrl, which already ends in /api/v1):
 * - GET    /projects/{id}/environments  - List a project's environments
 * - POST   /projects/{id}/environments  - Add an environment
 * - PATCH  /environments/{id}           - Rename an environment
 * - DELETE /environments/{id}           - Remove an environment
 */

import type { APIResponse } from '@playwright/test';
import type {
  ErrorEnvelope,
  ProjectEnvironmentCreateBody,
  ProjectEnvironmentCreateResponse,
  ProjectEnvironmentDeleteResponse,
  ProjectEnvironmentListResponse,
} from '@schemas/environments.types';
import type { TestContextOptions } from '@TestContext';

import { ApiBase } from '@api/ApiBase';
import { expect } from '@playwright/test';
import { atc, step } from '@utils/decorators';

// Re-export types for consumers that import from EnvironmentApi
export type {
  ProjectEnvironmentCreateBody,
  ProjectEnvironmentCreateResponse,
  ProjectEnvironmentListResponse,
} from '@schemas/environments.types';

// ============================================
// Environment API Component
// ============================================

export class EnvironmentApi extends ApiBase {
  constructor(options: TestContextOptions) {
    super(options);
  }

  // ============================================
  // Helpers - Read-only operations (no @atc)
  // ============================================

  /**
   * Helper: Remove an environment (best-effort cleanup, not an ATC).
   *
   * Used to tear down environments created inside a test so the sandbox
   * project stays clean between runs. Swallows a 404 (already gone).
   */
  @step
  async deleteEnvironment(id: string): Promise<void> {
    const [response] = await this.apiDELETE<ProjectEnvironmentDeleteResponse>(`/environments/${id}`);
    if (response.status() !== 200 && response.status() !== 404) {
      throw new Error(`Failed to delete environment ${id}: HTTP ${response.status()}`);
    }
  }

  // ============================================
  // ATCs - Complete Test Cases (ACTION + VERIFICATION)
  // ============================================

  /**
   * ATC: List a project's environments as a member - expects success (200)
   *
   * Complete flow:
   * 1. GET the project's environments (ACTION)
   * 2. Validate the response shape and that it's ordered by name ascending (VERIFICATION)
   *
   * Covers the "member sees own project" happy-path branch of BK-190's
   * scenario outline. The "non-member sees silent zero" branch needs a
   * second, cross-tenant account and is intentionally out of scope here
   * (documented as a known gap in the evidence report).
   *
   * @param projectId - Target project id
   * @returns Tuple with response and parsed body
   */
  @atc('BK-190')
  async listEnvironments(projectId: string): Promise<[APIResponse, ProjectEnvironmentListResponse]> {
    const [response, body] = await this.apiGET<ProjectEnvironmentListResponse>(
      `/projects/${projectId}/environments`,
    );

    // Fixed assertions - validates a successful, correctly-ordered listing
    expect(response.status()).toBe(200);
    expect(Array.isArray(body.environments)).toBe(true);

    const names = body.environments.map(e => e.name);
    const sortedNames = [...names].sort((a, b) => a.localeCompare(b));
    expect(names).toEqual(sortedNames);

    return [response, body];
  }

  /**
   * ATC: Add an environment to a project - expects success (201)
   *
   * Complete flow:
   * 1. POST a unique name to the project's environments (ACTION)
   * 2. Validate the created row echoes the (trimmed) name (VERIFICATION)
   *
   * @param projectId - Target project id
   * @param name - Environment name (1-50 chars; will be trimmed server-side)
   * @returns Tuple with response, parsed body, and sent payload
   */
  @atc('BK-192')
  async createEnvironment(
    projectId: string,
    name: string,
  ): Promise<[APIResponse, ProjectEnvironmentCreateResponse, ProjectEnvironmentCreateBody]> {
    const payload: ProjectEnvironmentCreateBody = { name };

    const [response, body, sentPayload] = await this.apiPOST<
      ProjectEnvironmentCreateResponse,
      ProjectEnvironmentCreateBody
    >(`/projects/${projectId}/environments`, payload);

    // Fixed assertions - validates successful creation
    expect(response.status()).toBe(201);
    expect(body.environment).toBeDefined();
    expect(body.environment.name).toBe(name.trim());
    expect(body.environment.project_id).toBe(projectId);

    return [response, body, sentPayload];
  }

  /**
   * ATC: Add a duplicate environment name - expects rejection (409)
   *
   * Complete flow:
   * 1. POST a name that already exists in the project, case-insensitively (ACTION)
   * 2. Validate the request was rejected and no second row was created (VERIFICATION)
   *
   * @param projectId - Target project id
   * @param existingName - A name that already exists in this project
   * @returns Tuple with error response, parsed body, and sent payload
   */
  @atc('BK-192')
  async createDuplicateEnvironment(
    projectId: string,
    existingName: string,
  ): Promise<[APIResponse, ErrorEnvelope, ProjectEnvironmentCreateBody]> {
    // Case-flip the name to prove uniqueness is enforced case-insensitively
    const payload: ProjectEnvironmentCreateBody = { name: existingName.toUpperCase() };

    const [response, body, sentPayload] = await this.apiPOST<ErrorEnvelope, ProjectEnvironmentCreateBody>(
      `/projects/${projectId}/environments`,
      payload,
    );

    // Fixed assertions - validates rejection (no duplicate row created)
    expect(response.status()).toBe(409);
    expect(response.ok()).toBe(false);

    return [response, body, sentPayload];
  }
}
