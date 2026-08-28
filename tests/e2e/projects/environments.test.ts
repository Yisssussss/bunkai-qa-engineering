/**
 * KATA Architecture - Project Environments (E2E / UI)
 *
 * Covers Jira story BK-148 "TMS-Project Environments" — UI side.
 *
 * ATC: BK-196 — full create → rename → delete flow through the project
 * explorer, exactly as specified in the ticket's Test Design (Gherkin +
 * data-testid selectors), verified against the SUT's own source.
 *
 * The target project is created fresh via the API (same account the
 * browser session already logged in as, via ui-auth.setup.ts) so the
 * test doesn't depend on any pre-existing shared fixture project.
 *
 * IMPORTANT: setup calls go through the COMBINED `test` fixture (not the
 * standalone `api`), because ApiBase prefers `page.request` when a page is
 * present — that's what makes the `POST /me/active-workspace` response's
 * `bk_active_ws` cookie land in the SAME cookie jar the browser navigates
 * with. Without this, the project explorer 404s: it resolves projects
 * within the session's active workspace, and a fresh workspace isn't
 * active until this call switches it.
 */

import type { TestProject, TestWorkspace } from '@data/types';

import { DataFactory } from '@DataFactory';
import { test } from '@TestFixture';
import { config } from '@variables';

interface WorkspaceCreateResponse { workspace: { id: string, slug: string, name: string } }
interface ProjectCreateResponse { project: { id: string, slug: string, name: string } }
interface ActiveWorkspaceResponse { workspace_id: string }

test.describe('BK-148: Project Environments (UI)', () => {
  let projectSlug: string;

  test.beforeEach(async ({ test: t }) => {
    // Fresh PAT via the browser's own request context
    await t.api.auth.signIn(config.testUser.email, config.testUser.password);

    const workspace = DataFactory.createWorkspace();
    const [, wsBody] = await t.api.apiPOST<WorkspaceCreateResponse, TestWorkspace>('/workspaces', workspace);

    const project = DataFactory.createProject();
    const [, projBody] = await t.api.apiPOST<ProjectCreateResponse, TestProject>(
      `/workspaces/${wsBody.workspace.id}/projects`,
      project,
    );
    projectSlug = projBody.project.slug;

    // The project explorer resolves projects within the ACTIVE workspace
    // (server-side `bk_active_ws` cookie) — switch to the one we just created.
    await t.api.apiPOST<ActiveWorkspaceResponse, { workspace_id: string }>(
      '/me/active-workspace',
      { workspace_id: wsBody.workspace.id },
    );
  });

  test('BK-196: creates, renames and deletes an environment via the UI', async ({ test: t }) => {
    await t.ui.projectExplorer.goto(projectSlug);

    const name = DataFactory.createEnvironmentName('e2e');
    const newName = DataFactory.createEnvironmentName('e2e-renamed');

    await t.ui.projectExplorer.createRenameDeleteEnvironment(name, newName);
  });
});
