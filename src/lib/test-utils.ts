import fc from "fast-check";

/**
 * Test utilities for property-based testing of the multi-account credentials feature.
 * These arbitraries generate valid and invalid test data for credential operations.
 */

/**
 * Arbitrary for generating valid credential data (without id, createdAt, updatedAt).
 * Used for testing credential creation and validation.
 */
export function credentialArbitrary() {
  return fc.record({
    label: fc.string({ minLength: 1, maxLength: 50 }),
    accessKeyId: fc
      .string({ minLength: 16, maxLength: 26 })
      .map((s) => "LTAI" + s),
    accessKeySecret: fc.string({ minLength: 30, maxLength: 30 }),
    regionId: fc.constantFrom(
      "cn-hangzhou",
      "cn-shanghai",
      "cn-beijing",
      "cn-shenzhen",
      "cn-qingdao",
      "cn-zhangjiakou",
      "cn-huhehaote"
    ),
  });
}

/**
 * Arbitrary for generating invalid credentials with missing required fields.
 * Used for testing validation logic.
 */
export function invalidCredentialArbitrary() {
  return fc.oneof(
    // Missing label (empty string)
    fc.record({
      label: fc.constant(""),
      accessKeyId: fc.string({ minLength: 20, maxLength: 30 }),
      accessKeySecret: fc.string({ minLength: 30, maxLength: 30 }),
      regionId: fc.string({ minLength: 1, maxLength: 20 }),
    }),
    // Missing accessKeyId (empty string)
    fc.record({
      label: fc.string({ minLength: 1, maxLength: 50 }),
      accessKeyId: fc.constant(""),
      accessKeySecret: fc.string({ minLength: 30, maxLength: 30 }),
      regionId: fc.string({ minLength: 1, maxLength: 20 }),
    }),
    // Missing accessKeySecret (empty string)
    fc.record({
      label: fc.string({ minLength: 1, maxLength: 50 }),
      accessKeyId: fc.string({ minLength: 20, maxLength: 30 }),
      accessKeySecret: fc.constant(""),
      regionId: fc.string({ minLength: 1, maxLength: 20 }),
    }),
    // Missing regionId (empty string)
    fc.record({
      label: fc.string({ minLength: 1, maxLength: 50 }),
      accessKeyId: fc.string({ minLength: 20, maxLength: 30 }),
      accessKeySecret: fc.string({ minLength: 30, maxLength: 30 }),
      regionId: fc.constant(""),
    })
  );
}

/**
 * Arbitrary for generating complete CredentialSet objects (with id, timestamps).
 * Used for testing operations on existing credentials.
 */
export function credentialSetArbitrary() {
  return fc.record({
    id: fc.uuid(),
    label: fc.string({ minLength: 1, maxLength: 50 }),
    accessKeyId: fc
      .string({ minLength: 16, maxLength: 26 })
      .map((s) => "LTAI" + s),
    accessKeySecret: fc.string({ minLength: 30, maxLength: 30 }),
    regionId: fc.constantFrom(
      "cn-hangzhou",
      "cn-shanghai",
      "cn-beijing",
      "cn-shenzhen",
      "cn-qingdao",
      "cn-zhangjiakou",
      "cn-huhehaote"
    ),
    createdAt: fc.integer({ min: 1600000000000, max: Date.now() }),
    updatedAt: fc.integer({ min: 1600000000000, max: Date.now() }),
  });
}

/**
 * Arbitrary for generating legacy credential data (old format).
 * Used for testing migration logic.
 */
export function legacyCredentialArbitrary() {
  return fc.record({
    accessKeyId: fc
      .string({ minLength: 16, maxLength: 26 })
      .map((s) => "LTAI" + s),
    accessKeySecret: fc.string({ minLength: 30, maxLength: 30 }),
    regionId: fc.constantFrom(
      "cn-hangzhou",
      "cn-shanghai",
      "cn-beijing",
      "cn-shenzhen"
    ),
  });
}

/**
 * Arbitrary for generating arrays of credentials with unique labels.
 * Used for testing operations on multiple credentials.
 */
export function uniqueCredentialsArbitrary(minLength = 1, maxLength = 10) {
  return fc
    .array(credentialArbitrary(), { minLength, maxLength })
    .map((credentials) => {
      // Ensure unique labels by appending index
      return credentials.map((cred, index) => ({
        ...cred,
        label: `${cred.label}-${index}`,
      }));
    });
}

/**
 * Helper to clear localStorage before tests.
 * Call this in beforeEach to ensure clean state.
 */
export function clearTestStorage() {
  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.clear();
  }
}

/**
 * Helper to set legacy credentials in localStorage for migration tests.
 */
export function setLegacyCredentials(
  accessKeyId: string,
  accessKeySecret: string,
  regionId: string
) {
  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.setItem("aliyun:accessKeyId", accessKeyId);
    window.localStorage.setItem("aliyun:accessKeySecret", accessKeySecret);
    window.localStorage.setItem("aliyun:regionId", regionId);
  }
}
