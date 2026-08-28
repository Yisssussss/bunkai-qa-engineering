/**
 * KATA Architecture - Layer 3: Project Explorer Page Component
 *
 * UI component for the Bunkai TMS project explorer (the project's main
 * page at `/projects/{slug}`), scoped to the Environments panel
 * (Jira story BK-148 — list, add, rename, remove environments).
 *
 * Page: /projects/{slug} (main page renders `project-explorer.tsx`)
 *
 * Selectors verified directly against the SUT source
 * (`app/(app)/projects/[projectSlug]/project-explorer.tsx` +
 * `create-environment-form.tsx` / `rename-environment-form.tsx` /
 * `delete-environment-dialog.tsx` on the `staging` branch of
 * upex-bunkai-tms) — not just the Jira ticket's Gherkin.
 */

import type { ProjectEnvironmentCreateResponse } from '@schemas/environments.types';
import type { TestContextOptions } from '@TestContext';

import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect } from '@playwright/test';
import { UiBase } from '@ui/UiBase';
import { atc, step } from '@utils/decorators';
import * as allure from 'allure-js-commons';
import { ContentType } from 'allure-js-commons';

const EVIDENCE_DIR = resolve('evidence/BK-148');

/**
 * Capture a screenshot, attach it to Allure, and persist it to
 * evidence/BK-148/ so it can be embedded in the standalone HTML report.
 */
async function captureEvidence(page: import('@playwright/test').Page, label: string): Promise<void> {
  const screenshot = await page.screenshot();
  await allure.attachment(label, screenshot, ContentType.PNG);

  mkdirSync(EVIDENCE_DIR, { recursive: true });
  writeFileSync(resolve(EVIDENCE_DIR, `${label}.png`), screenshot);
}

// ============================================
// Project Explorer Page Component
// ============================================

export class ProjectExplorerPage extends UiBase {
  constructor(options: TestContextOptions) {
    super(options);
  }

  // ============================================
  // Navigation (Public)
  // ============================================

  /**
   * Navigate to a project's explorer page.
   * Call this BEFORE using explorer ATCs.
   */
  @step
  async goto(projectSlug: string): Promise<void> {
    await this.page.goto(this.buildUrl(`/projects/${projectSlug}`));
    await expect(this.page.getByTestId('explorer-panel')).toBeVisible();
  }

  // ============================================
  // ATCs - Complete Test Cases
  // ============================================

  /**
   * ATC: Create, rename and delete an environment via the UI - expects success
   *
   * IMPORTANT: Call goto() before this ATC.
   *
   * Complete flow (ACTION + VERIFICATION at each stage):
   * 1. Click "Add environment" → fill name → submit → row appears
   * 2. Open the row's menu → Rename → fill new name → submit → row updates
   * 3. Open the row's menu → Remove → confirm → row disappears
   *
   * The created environment's id is captured by intercepting the create
   * response (needed to target the row-scoped `{testid}-{id}` selectors).
   *
   * @param name - Initial environment name
   * @param newName - Name to rename it to
   */
  @atc('BK-196')
  async createRenameDeleteEnvironment(name: string, newName: string): Promise<void> {
    // ---- CREATE ----
    const { responseBody: createBody } = await this.interceptResponse<unknown, ProjectEnvironmentCreateResponse>({
      urlPattern: /\/api\/v1\/projects\/.*\/environments$/,
      action: async () => {
        await this.page.getByTestId('environment-add').click();
        await this.page.getByTestId('create-environment-name').fill(name);
        await this.page.getByTestId('create-environment-submit').click();
      },
    });

    const environmentId = createBody?.environment.id;
    expect(environmentId, 'create-environment response should carry the new environment id').toBeDefined();

    const row = this.page.getByTestId(`explorer-environment-${environmentId}`);
    await expect(row).toBeVisible();
    await expect(row).toContainText(name);
    await captureEvidence(this.page, 'BK-196-01-created');

    // ---- RENAME ----
    await this.page.getByTestId(`environment-menu-${environmentId}`).click();
    await this.page.getByTestId(`environment-rename-${environmentId}`).click();
    await this.page.getByTestId('rename-environment-name').fill(newName);
    await this.page.getByTestId('rename-environment-submit').click();
    await expect(row).toContainText(newName);
    await captureEvidence(this.page, 'BK-196-02-renamed');

    // ---- DELETE ----
    await this.page.getByTestId(`environment-menu-${environmentId}`).click();
    await this.page.getByTestId(`environment-remove-${environmentId}`).click();
    await this.page.getByTestId('delete-environment-confirm').click();
    await expect(row).toHaveCount(0);
    await captureEvidence(this.page, 'BK-196-03-deleted');
  }
}
