import { describe, it, expect, beforeEach } from "vitest";
import fc from "fast-check";
import {
  credentialArbitrary,
  invalidCredentialArbitrary,
  credentialSetArbitrary,
  legacyCredentialArbitrary,
  uniqueCredentialsArbitrary,
  clearTestStorage,
  setLegacyCredentials,
} from "./test-utils";

describe("Test Utilities", () => {
  beforeEach(() => {
    clearTestStorage();
  });

  describe("credentialArbitrary", () => {
    it("should generate valid credential data", () => {
      fc.assert(
        fc.property(credentialArbitrary(), (credential) => {
          expect(credential.label).toBeTruthy();
          expect(credential.label.length).toBeGreaterThan(0);
          expect(credential.label.length).toBeLessThanOrEqual(50);
          expect(credential.accessKeyId).toMatch(/^LTAI/);
          expect(credential.accessKeySecret).toHaveLength(30);
          expect(credential.regionId).toBeTruthy();
        }),
        { numRuns: 100 }
      );
    });
  });

  describe("invalidCredentialArbitrary", () => {
    it("should generate credentials with at least one empty required field", () => {
      fc.assert(
        fc.property(invalidCredentialArbitrary(), (credential) => {
          const hasEmptyField =
            credential.label === "" ||
            credential.accessKeyId === "" ||
            credential.accessKeySecret === "" ||
            credential.regionId === "";
          expect(hasEmptyField).toBe(true);
        }),
        { numRuns: 100 }
      );
    });
  });

  describe("credentialSetArbitrary", () => {
    it("should generate complete CredentialSet objects", () => {
      fc.assert(
        fc.property(credentialSetArbitrary(), (credentialSet) => {
          expect(credentialSet.id).toBeTruthy();
          expect(credentialSet.label).toBeTruthy();
          expect(credentialSet.accessKeyId).toMatch(/^LTAI/);
          expect(credentialSet.accessKeySecret).toHaveLength(30);
          expect(credentialSet.regionId).toBeTruthy();
          expect(credentialSet.createdAt).toBeGreaterThan(0);
          expect(credentialSet.updatedAt).toBeGreaterThan(0);
        }),
        { numRuns: 100 }
      );
    });
  });

  describe("legacyCredentialArbitrary", () => {
    it("should generate legacy credential format", () => {
      fc.assert(
        fc.property(legacyCredentialArbitrary(), (legacy) => {
          expect(legacy.accessKeyId).toMatch(/^LTAI/);
          expect(legacy.accessKeySecret).toHaveLength(30);
          expect(legacy.regionId).toBeTruthy();
          expect(legacy).not.toHaveProperty("id");
          expect(legacy).not.toHaveProperty("label");
        }),
        { numRuns: 100 }
      );
    });
  });

  describe("uniqueCredentialsArbitrary", () => {
    it("should generate credentials with unique labels", () => {
      fc.assert(
        fc.property(
          uniqueCredentialsArbitrary(2, 5),
          (credentials) => {
            const labels = credentials.map((c) => c.label);
            const uniqueLabels = new Set(labels);
            expect(uniqueLabels.size).toBe(labels.length);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe("clearTestStorage", () => {
    it("should clear localStorage", () => {
      localStorage.setItem("test-key", "test-value");
      expect(localStorage.getItem("test-key")).toBe("test-value");
      
      clearTestStorage();
      
      expect(localStorage.getItem("test-key")).toBeNull();
    });
  });

  describe("setLegacyCredentials", () => {
    it("should set legacy credentials in localStorage", () => {
      setLegacyCredentials("LTAI123", "secret123", "cn-hangzhou");
      
      expect(localStorage.getItem("aliyun:accessKeyId")).toBe("LTAI123");
      expect(localStorage.getItem("aliyun:accessKeySecret")).toBe("secret123");
      expect(localStorage.getItem("aliyun:regionId")).toBe("cn-hangzhou");
    });
  });
});
