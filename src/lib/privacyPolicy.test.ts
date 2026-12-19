import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PRIVACY_POLICY_CONFIG,
  hasUnresolvedPrivacyPolicyValues,
  parsePrivacyPolicyConfig,
} from './privacyPolicy';

describe('parsePrivacyPolicyConfig', () => {
  it('accepts a complete deployment policy configuration', () => {
    expect(parsePrivacyPolicyConfig(DEFAULT_PRIVACY_POLICY_CONFIG)).toEqual(
      DEFAULT_PRIVACY_POLICY_CONFIG,
    );
  });

  it('rejects missing policy disclosures', () => {
    expect(() => parsePrivacyPolicyConfig({ controllerName: 'School' })).toThrow();
  });

  it('detects unverified and placeholder disclosures', () => {
    expect(hasUnresolvedPrivacyPolicyValues(DEFAULT_PRIVACY_POLICY_CONFIG)).toBe(true);
    expect(
      hasUnresolvedPrivacyPolicyValues({
        ...DEFAULT_PRIVACY_POLICY_CONFIG,
        controllerName: 'Example School',
        contactDepartment: 'Student Affairs',
        contactEmail: 'privacy@example.edu',
        contactPhone: '',
        serviceRegion: 'Singapore',
        retention: {
          accounts: 'Until 2028-12-19',
          pointsAndRedemptions: 'Until 2028-12-19',
          classAndAssignmentRecords: 'Until 2028-12-19',
          securityLogs: 'Until 2028-12-19',
          terminalDevices: 'Until 2028-12-19',
          browserStorage: 'Until user clears browser storage',
        },
      }),
    ).toBe(false);
  });
});
