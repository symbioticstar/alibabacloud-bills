/**
 * Tests for active credential management (Task 2.15)
 * 
 * These tests verify:
 * - getActiveCredential() retrieves the active credential by ID
 * - setActiveCredential() sets active ID and persists to storage
 * - initialize() auto-selects first credential if none active
 */

import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { CredentialManager, CredentialSet } from "./credential-manager";

describe("Active Credential Management (Task 2.15)", () => {
  // Store original localStorage to restore after tests
  let originalLocalStorage: Storage;

  beforeEach(() => {
    // Save original localStorage
    originalLocalStorage = global.localStorage;
    
    // Create a mock localStorage
    const store: Record<string, string> = {};
    global.localStorage = {
      getItem: (key: string) => store[key] || null,
      setItem: (key: string, value: string) => { store[key] = value; },
      removeItem: (key: string) => { delete store[key]; },
      clear: () => { Object.keys(store).forEach(key => delete store[key]); },
      key: (index: number) => Object.keys(store)[index] || null,
      length: Object.keys(store).length
    } as Storage;
  });

  afterEach(() => {
    // Restore original localStorage
    global.localStorage = originalLocalStorage;
  });

  describe("getActiveCredential()", () => {
    it("should return null when no active credential is set", () => {
      // Initialize with empty storage
      const storage = {
        credentials: [],
        activeCredentialId: null,
        version: 1
      };
      localStorage.setItem("aliyun:credentials:v2", JSON.stringify(storage));

      const result = CredentialManager.getActiveCredential();
      expect(result).toBeNull();
    });

    it("should return the active credential when one is set", () => {
      // Create a credential
      const credential: CredentialSet = {
        id: "test-id-1",
        label: "Test Account",
        accessKeyId: "LTAI-test-key",
        accessKeySecret: "test-secret-123456789012345678",
        regionId: "cn-hangzhou",
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      // Initialize storage with active credential
      const storage = {
        credentials: [credential],
        activeCredentialId: "test-id-1",
        version: 1
      };
      localStorage.setItem("aliyun:credentials:v2", JSON.stringify(storage));

      const result = CredentialManager.getActiveCredential();
      expect(result).not.toBeNull();
      expect(result?.id).toBe("test-id-1");
      expect(result?.label).toBe("Test Account");
    });

    it("should return null when active credential ID doesn't exist", () => {
      // Create a credential
      const credential: CredentialSet = {
        id: "test-id-1",
        label: "Test Account",
        accessKeyId: "LTAI-test-key",
        accessKeySecret: "test-secret-123456789012345678",
        regionId: "cn-hangzhou",
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      // Initialize storage with non-existent active credential ID
      const storage = {
        credentials: [credential],
        activeCredentialId: "non-existent-id",
        version: 1
      };
      localStorage.setItem("aliyun:credentials:v2", JSON.stringify(storage));

      const result = CredentialManager.getActiveCredential();
      expect(result).toBeNull();
    });
  });

  describe("setActiveCredential()", () => {
    it("should set the active credential and persist to storage", () => {
      // Create credentials
      const credential1: CredentialSet = {
        id: "test-id-1",
        label: "Account 1",
        accessKeyId: "LTAI-test-key-1",
        accessKeySecret: "test-secret-123456789012345678",
        regionId: "cn-hangzhou",
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      const credential2: CredentialSet = {
        id: "test-id-2",
        label: "Account 2",
        accessKeyId: "LTAI-test-key-2",
        accessKeySecret: "test-secret-987654321098765432",
        regionId: "cn-shanghai",
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      // Initialize storage
      const storage = {
        credentials: [credential1, credential2],
        activeCredentialId: null,
        version: 1
      };
      localStorage.setItem("aliyun:credentials:v2", JSON.stringify(storage));

      // Set active credential
      CredentialManager.setActiveCredential("test-id-2");

      // Verify it was persisted
      const updatedStorage = JSON.parse(localStorage.getItem("aliyun:credentials:v2") || "{}");
      expect(updatedStorage.activeCredentialId).toBe("test-id-2");

      // Verify getActiveCredential returns the correct one
      const activeCredential = CredentialManager.getActiveCredential();
      expect(activeCredential?.id).toBe("test-id-2");
      expect(activeCredential?.label).toBe("Account 2");
    });

    it("should throw error when credential ID doesn't exist", () => {
      // Initialize storage with one credential
      const credential: CredentialSet = {
        id: "test-id-1",
        label: "Test Account",
        accessKeyId: "LTAI-test-key",
        accessKeySecret: "test-secret-123456789012345678",
        regionId: "cn-hangzhou",
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      const storage = {
        credentials: [credential],
        activeCredentialId: null,
        version: 1
      };
      localStorage.setItem("aliyun:credentials:v2", JSON.stringify(storage));

      // Try to set non-existent credential as active
      expect(() => {
        CredentialManager.setActiveCredential("non-existent-id");
      }).toThrow("Credential with ID non-existent-id not found");
    });
  });

  describe("initialize()", () => {
    it("should auto-select first credential when none is active", () => {
      // Create credentials
      const credential1: CredentialSet = {
        id: "test-id-1",
        label: "Account 1",
        accessKeyId: "LTAI-test-key-1",
        accessKeySecret: "test-secret-123456789012345678",
        regionId: "cn-hangzhou",
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      const credential2: CredentialSet = {
        id: "test-id-2",
        label: "Account 2",
        accessKeyId: "LTAI-test-key-2",
        accessKeySecret: "test-secret-987654321098765432",
        regionId: "cn-shanghai",
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      // Initialize storage with no active credential
      const storage = {
        credentials: [credential1, credential2],
        activeCredentialId: null,
        version: 1
      };
      localStorage.setItem("aliyun:credentials:v2", JSON.stringify(storage));

      // Run initialize
      const result = CredentialManager.initialize();

      // Verify first credential was auto-selected
      expect(result.activeCredentialId).toBe("test-id-1");

      // Verify it was persisted
      const updatedStorage = JSON.parse(localStorage.getItem("aliyun:credentials:v2") || "{}");
      expect(updatedStorage.activeCredentialId).toBe("test-id-1");
    });

    it("should not change active credential if one is already set", () => {
      // Create credentials
      const credential1: CredentialSet = {
        id: "test-id-1",
        label: "Account 1",
        accessKeyId: "LTAI-test-key-1",
        accessKeySecret: "test-secret-123456789012345678",
        regionId: "cn-hangzhou",
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      const credential2: CredentialSet = {
        id: "test-id-2",
        label: "Account 2",
        accessKeyId: "LTAI-test-key-2",
        accessKeySecret: "test-secret-987654321098765432",
        regionId: "cn-shanghai",
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      // Initialize storage with second credential as active
      const storage = {
        credentials: [credential1, credential2],
        activeCredentialId: "test-id-2",
        version: 1
      };
      localStorage.setItem("aliyun:credentials:v2", JSON.stringify(storage));

      // Run initialize
      const result = CredentialManager.initialize();

      // Verify active credential was not changed
      expect(result.activeCredentialId).toBe("test-id-2");
    });

    it("should not set active credential when credential list is empty", () => {
      // Initialize storage with empty credentials
      const storage = {
        credentials: [],
        activeCredentialId: null,
        version: 1
      };
      localStorage.setItem("aliyun:credentials:v2", JSON.stringify(storage));

      // Run initialize
      const result = CredentialManager.initialize();

      // Verify no active credential was set
      expect(result.activeCredentialId).toBeNull();
    });

    it("should migrate legacy credentials and set as active", () => {
      // Set up legacy credentials
      localStorage.setItem("aliyun:accessKeyId", "LTAI-legacy-key");
      localStorage.setItem("aliyun:accessKeySecret", "legacy-secret-123456789012345678");
      localStorage.setItem("aliyun:regionId", "cn-hangzhou");

      // Run initialize
      const result = CredentialManager.initialize();

      // Verify migration occurred
      expect(result.credentials.length).toBe(1);
      expect(result.credentials[0].label).toBe("Default Account");
      expect(result.credentials[0].accessKeyId).toBe("LTAI-legacy-key");

      // Verify migrated credential was set as active
      expect(result.activeCredentialId).toBe(result.credentials[0].id);

      // Verify legacy keys were removed
      expect(localStorage.getItem("aliyun:accessKeyId")).toBeNull();
      expect(localStorage.getItem("aliyun:accessKeySecret")).toBeNull();
      expect(localStorage.getItem("aliyun:regionId")).toBeNull();
    });
  });
});
