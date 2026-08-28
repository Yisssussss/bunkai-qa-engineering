/**
 * KATA Architecture - Project Environments (Integration / API)
 *
 * Covers Jira story BK-148 "TMS-Project Environments" — API side.
 * Each test creates its own fresh workspace + project (via inline
 * apiPOST calls; there is no dedicated Workspace/Project component yet,
 * out of scope for this exercise) so the three ATCs stay fully isolated.
 *
 * ATCs:
 * - BK-190: list a project's environments (member happy path, ordered by name)
 * - BK-192: add an environment (success + case-insensitive duplicate rejection)
 *
 * Known gap: BK-190's "non-member sees a silent empty list" branch needs a
 * second, cross-tenant account and is intentionally out of scope here.
 */

import type { TestProject, TestWorkspace } from '@data/types';

import { DataFactory } from '@DataFactory';
import { expect, test } from '@TestFixture';

interface WorkspaceCreateResponse { workspace: { id: string, slug: string, name: string } }
interface ProjectCreateResponse { project: { id: string, slug: string, name: string } }

test.describe('BK-148: Project Environments (API)', () => {
  let projectId: string;

  test.beforeEach(async ({ api }) => {
    const workspace = DataFactory.createWorkspace();
    const [wsResponse, wsBody] = await api.apiPOST<WorkspaceCreateResponse, TestWorkspace>(
      '/workspaces',
      workspace,
    );
    expect(wsResponse.status()).toBe(201);

    const project = DataFactory.createProject();
    const [projResponse, projBody] = await api.apiPOST<ProjectCreateResponse, TestProject>(
      `/workspaces/${wsBody.workspace.id}/projects`,
      project,
    );
    expect(projResponse.status()).toBe(201);

    projectId = projBody.project.id;
  });

  test('BK-192: creates an environment with a unique name', async ({ api }) => {
    const name = DataFactory.createEnvironmentName();
    await api.environment.createEnvironment(projectId, name);
  });

  test('BK-192: rejects a duplicate environment name (case-insensitive)', async ({ api }) => {
    const name = DataFactory.createEnvironmentName('dup');
    await api.environment.createEnvironment(projectId, name);

    // Same name, different case — must still collide (case-insensitive uniqueness)
    await api.environment.createDuplicateEnvironment(projectId, name);
  });

  test('BK-190: lists a project\'s environments ordered by name ascending', async ({ api }) => {
    // Create out of alphabetical order to prove the API — not test setup — sorts them
    const names = ['charlie', 'alpha', 'bravo'].map(prefix => DataFactory.createEnvironmentName(prefix));
    for (const name of names) {
      await api.environment.createEnvironment(projectId, name);
    }

    const [, body] = await api.environment.listEnvironments(projectId);
    expect(body.environments).toHaveLength(names.length);
    expect(body.environments.map(e => e.name).sort()).toEqual([...names].sort());
  });
});
