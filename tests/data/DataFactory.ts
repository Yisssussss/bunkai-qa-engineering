/**
 * KATA Architecture - Data Factory
 *
 * Generador centralizado de datos de prueba.
 * Regla de oro: NUNCA datos estáticos, siempre dinámicos con Faker.
 *
 * Acceso:
 *   - Desde componentes: this.data.createUser()
 *   - Import directo: import { DataFactory } from '@DataFactory'
 */

import type { TestAtc, TestCredentials, TestProject, TestUser, TestWorkspace } from './types';

import { faker } from '@faker-js/faker';

export class DataFactory {
  // ============================================
  // HELPERS PRIVADOS
  // ============================================

  private static uniqueId(): string {
    return `${Date.now()}-${faker.string.alphanumeric(6)}`;
  }

  private static testEmail(prefix = 'test'): string {
    const id = faker.string.alphanumeric(6).toLowerCase();
    const name = faker.person.firstName().toLowerCase();
    return `${prefix}.${name}.${id}@example.com`;
  }

  private static securePassword(): string {
    return `Test${faker.string.alphanumeric(8)}!`;
  }

  // ============================================
  // GENERADORES PRINCIPALES
  // ============================================

  /**
   * Genera un usuario completo para testing
   * @param overrides - Propiedades a sobreescribir
   */
  static createUser(overrides?: Partial<TestUser>): TestUser {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();

    return {
      email: this.testEmail(),
      password: this.securePassword(),
      name: `${firstName} ${lastName}`,
      firstName,
      lastName,
      ...overrides,
    };
  }

  /**
   * Genera solo credenciales (email + password)
   * @param overrides - Propiedades a sobreescribir
   */
  static createCredentials(overrides?: Partial<TestCredentials>): TestCredentials {
    return {
      email: this.testEmail(),
      password: this.securePassword(),
      ...overrides,
    };
  }

  /**
   * Genera un ID único para identificar datos de test
   * Útil para cleanup y trazabilidad
   */
  static createTestId(prefix = 'test'): string {
    return `${prefix}-${this.uniqueId()}`;
  }

  // ============================================
  // PROJECT-SPECIFIC (Bunkai TMS)
  // ============================================

  /**
   * Genera datos mínimos de ATC (Atomic Test Component) para testing.
   * Solo title/description — el resto del payload (steps, assertions, AC links)
   * depende de la jerarquía project/module/user-story que se construye in-test.
   */
  static createAtc(overrides?: Partial<TestAtc>): TestAtc {
    return {
      title: `ATC ${faker.hacker.verb()} ${faker.string.alphanumeric(6)}`,
      description: faker.lorem.sentence(),
      ...overrides,
    };
  }

  /**
   * Genera datos de un Workspace único (nombre + slug).
   */
  static createWorkspace(overrides?: Partial<TestWorkspace>): TestWorkspace {
    const id = this.uniqueId();
    return {
      name: `QA Workspace ${id}`,
      slug: `qa-ws-${id}`.toLowerCase(),
      ...overrides,
    };
  }

  /**
   * Genera datos de un Project único (nombre + descripción opcional).
   */
  static createProject(overrides?: Partial<TestProject>): TestProject {
    return {
      name: `QA Project ${this.uniqueId()}`,
      description: 'Created by an automated test — safe to delete.',
      ...overrides,
    };
  }

  /**
   * Genera un nombre de Environment único (1-50 chars, trims to something sane).
   */
  static createEnvironmentName(prefix = 'env'): string {
    return `${prefix}-${faker.string.alphanumeric(8).toLowerCase()}`;
  }
}

export default DataFactory;
