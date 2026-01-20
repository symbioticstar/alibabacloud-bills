/**
 * Credential Manager Module
 * 
 * Manages multiple Alibaba Cloud credential sets with support for:
 * - CRUD operations on credentials
 * - Active credential selection
 * - Legacy credential migration
 * - Validation and error handling
 */

/**
 * Represents a single credential set for an Alibaba Cloud account
 */
export interface CredentialSet {
  /** Unique identifier (UUID v4) */
  id: string;
  /** User-friendly name (1-50 characters, unique) */
  label: string;
  /** Alibaba Cloud Access Key ID (format: LTAI*) */
  accessKeyId: string;
  /** Alibaba Cloud Secret Key (30 characters) */
  accessKeySecret: string;
  /** Alibaba Cloud Region ID (e.g., "cn-hangzhou", "cn-shanghai") */
  regionId: string;
  /** Creation timestamp (Unix milliseconds) */
  createdAt: number;
  /** Last update timestamp (Unix milliseconds) */
  updatedAt: number;
}

/**
 * Storage structure for all credentials and active selection
 */
export interface CredentialStorage {
  /** Array of all stored credential sets */
  credentials: CredentialSet[];
  /** ID of the currently active credential, or null if none selected */
  activeCredentialId: string | null;
  /** Schema version for future migrations */
  version: number;
}

/**
 * Result of credential validation
 */
export interface ValidationResult {
  /** Whether the credential is valid */
  valid: boolean;
  /** Array of error messages for invalid fields */
  errors: string[];
}

/**
 * Input type for adding a new credential (excludes auto-generated fields)
 */
export type CredentialInput = Omit<CredentialSet, "id" | "createdAt" | "updatedAt">;

/**
 * Input type for updating an existing credential (excludes immutable fields)
 */
export type CredentialUpdate = Partial<Omit<CredentialSet, "id" | "createdAt">>;

/**
 * Credential Manager Class
 * 
 * Provides static methods for managing credential storage and operations
 */
export class CredentialManager {
  /** Storage key for the new multi-credential format */
  private static readonly STORAGE_KEY = "aliyun:credentials:v2";
  
  /** Legacy storage keys for migration */
  private static readonly LEGACY_KEYS = {
    accessKeyId: "aliyun:accessKeyId",
    accessKeySecret: "aliyun:accessKeySecret",
    regionId: "aliyun:regionId"
  };

  /** Current schema version */
  private static readonly CURRENT_VERSION = 1;

  /**
   * Load all credentials from localStorage
   * 
   * @returns CredentialStorage object with credentials and active selection
   * @throws Error if localStorage is unavailable
   */
  static loadCredentials(): CredentialStorage {
    try {
      // Check if localStorage is available
      if (typeof window === "undefined" || !window.localStorage) {
        throw new Error("localStorage is not available");
      }

      const stored = localStorage.getItem(this.STORAGE_KEY);
      
      // Return empty storage if nothing is stored yet
      if (!stored) {
        return {
          credentials: [],
          activeCredentialId: null,
          version: this.CURRENT_VERSION
        };
      }

      // Parse stored data
      let parsed: unknown;
      try {
        parsed = JSON.parse(stored);
      } catch {
        // Handle JSON parse errors
        throw new Error("Credential data is corrupted. Unable to parse stored credentials.");
      }
      
      // Validate the structure after successful parsing
      if (typeof parsed !== "object" || parsed === null) {
        throw new Error("Invalid credentials data structure");
      }
      
      const data = parsed as Record<string, unknown>;
      if (!data.credentials || !Array.isArray(data.credentials)) {
        throw new Error("Invalid credentials data structure");
      }
      
      return data as unknown as CredentialStorage;
    } catch (error) {
      // Re-throw with context
      if (error instanceof Error) {
        throw error;
      }
      throw new Error("Unable to access browser storage. Please check your browser settings.");
    }
  }

  /**
   * Save credentials to localStorage
   * 
   * @param storage - CredentialStorage object to save
   * @throws Error if localStorage is unavailable or full
   */
  static saveCredentials(storage: CredentialStorage): void {
    try {
      // Check if localStorage is available
      if (typeof window === "undefined" || !window.localStorage) {
        throw new Error("localStorage is not available");
      }

      // Serialize and save
      const serialized = JSON.stringify(storage);
      localStorage.setItem(this.STORAGE_KEY, serialized);
    } catch (error) {
      // Handle quota exceeded error
      if (error instanceof Error && error.name === "QuotaExceededError") {
        throw new Error("Storage is full. Please delete some credentials or clear browser data.");
      }
      
      // Handle other errors
      if (error instanceof Error) {
        throw error;
      }
      
      throw new Error("Unable to save credentials. Please check your browser settings.");
    }
  }

  /**
   * Migrate legacy credentials from old storage format to new format
   * 
   * Checks for credentials stored in the legacy format (separate localStorage keys)
   * and migrates them to the new multi-credential format with a "Default Account" label.
   * After successful migration, removes the legacy keys from localStorage.
   * 
   * @returns true if migration was performed, false if no legacy credentials found
   * @throws Error if localStorage is unavailable
   */
  static migrateLegacyCredentials(): boolean {
    try {
      // Check if localStorage is available
      if (typeof window === "undefined" || !window.localStorage) {
        throw new Error("localStorage is not available");
      }

      // Check if new format already exists - no need to migrate
      const existingStorage = localStorage.getItem(this.STORAGE_KEY);
      if (existingStorage) {
        return false; // Already migrated or using new format
      }

      // Check for legacy credentials
      const accessKeyId = localStorage.getItem(this.LEGACY_KEYS.accessKeyId);
      const accessKeySecret = localStorage.getItem(this.LEGACY_KEYS.accessKeySecret);
      const regionId = localStorage.getItem(this.LEGACY_KEYS.regionId);

      // If any legacy key is missing, no migration needed
      if (!accessKeyId || !accessKeySecret || !regionId) {
        return false;
      }

      // Generate UUID for the migrated credential
      const id = this.generateUUID();
      const now = Date.now();

      // Create migrated credential with "Default Account" label
      const migratedCredential: CredentialSet = {
        id,
        label: "Default Account",
        accessKeyId,
        accessKeySecret,
        regionId,
        createdAt: now,
        updatedAt: now
      };

      // Create new storage structure with migrated credential
      const storage: CredentialStorage = {
        credentials: [migratedCredential],
        activeCredentialId: id, // Set as active credential
        version: this.CURRENT_VERSION
      };

      // Save to new format
      this.saveCredentials(storage);

      // Remove legacy keys after successful migration
      localStorage.removeItem(this.LEGACY_KEYS.accessKeyId);
      localStorage.removeItem(this.LEGACY_KEYS.accessKeySecret);
      localStorage.removeItem(this.LEGACY_KEYS.regionId);

      return true; // Migration successful
    } catch (error) {
      // Re-throw with context
      if (error instanceof Error) {
        throw error;
      }
      throw new Error("Unable to migrate legacy credentials");
    }
  }

  /**
   * Validate a credential set
   * 
   * Checks that all required fields are present and non-empty, and that the label
   * is unique among existing credentials.
   * 
   * @param credential - Partial credential data to validate
   * @param excludeId - Optional credential ID to exclude from uniqueness check (for updates)
   * @returns ValidationResult with valid flag and array of error messages
   */
  static validateCredential(credential: Partial<CredentialSet>, excludeId?: string): ValidationResult {
    const errors: string[] = [];

    // Check required fields are present and non-empty
    if (!credential.label || credential.label.trim() === "") {
      errors.push("Label is required");
    }

    if (!credential.accessKeyId || credential.accessKeyId.trim() === "") {
      errors.push("Access Key ID is required");
    }

    if (!credential.accessKeySecret || credential.accessKeySecret.trim() === "") {
      errors.push("Secret Key is required");
    }

    if (!credential.regionId || credential.regionId.trim() === "") {
      errors.push("Region ID is required");
    }

    // Check label uniqueness if label is provided
    if (credential.label && credential.label.trim() !== "") {
      if (!this.isLabelUnique(credential.label, excludeId)) {
        errors.push("An account with this label already exists. Please choose a different label.");
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Check if a label is unique among existing credentials
   * 
   * @param label - Label to check for uniqueness
   * @param excludeId - Optional credential ID to exclude from the check (for updates)
   * @returns true if the label is unique, false otherwise
   */
  static isLabelUnique(label: string, excludeId?: string): boolean {
    try {
      const storage = this.loadCredentials();
      
      // Check if any credential has the same label (case-insensitive comparison)
      const normalizedLabel = label.trim().toLowerCase();
      
      return !storage.credentials.some(cred => {
        // Skip the credential being updated
        if (excludeId && cred.id === excludeId) {
          return false;
        }
        
        // Compare labels (case-insensitive)
        return cred.label.trim().toLowerCase() === normalizedLabel;
      });
    } catch {
      // If we can't load credentials, assume label is unique
      // This allows adding the first credential even if storage is empty
      return true;
    }
  }

  /**
   * Add a new credential set
   * 
   * Generates a unique ID and timestamps, validates the credential data,
   * and saves it to storage.
   * 
   * @param credential - Credential data without id, createdAt, and updatedAt
   * @returns The newly created CredentialSet with generated fields
   * @throws Error if validation fails or storage operation fails
   */
  static addCredential(credential: CredentialInput): CredentialSet {
    // Validate the credential data
    const validation = this.validateCredential(credential);
    if (!validation.valid) {
      throw new Error(`Validation failed: ${validation.errors.join(", ")}`);
    }

    // Generate ID and timestamps
    const id = this.generateUUID();
    const now = Date.now();

    // Create the complete credential set
    const newCredential: CredentialSet = {
      id,
      label: credential.label.trim(),
      accessKeyId: credential.accessKeyId.trim(),
      accessKeySecret: credential.accessKeySecret.trim(),
      regionId: credential.regionId.trim(),
      createdAt: now,
      updatedAt: now
    };

    // Load current storage
    const storage = this.loadCredentials();

    // Add the new credential
    storage.credentials.push(newCredential);

    // Save updated storage
    this.saveCredentials(storage);

    return newCredential;
  }

  /**
   * Update an existing credential set
   * 
   * Preserves the original ID and createdAt timestamp, updates the updatedAt
   * timestamp, validates the changes, and saves to storage.
   * 
   * @param id - ID of the credential to update
   * @param updates - Partial credential data with fields to update
   * @returns The updated CredentialSet
   * @throws Error if credential not found, validation fails, or storage operation fails
   */
  static updateCredential(id: string, updates: CredentialUpdate): CredentialSet {
    // Load current storage
    const storage = this.loadCredentials();

    // Find the credential to update
    const index = storage.credentials.findIndex(cred => cred.id === id);
    if (index === -1) {
      throw new Error(`Credential with ID ${id} not found`);
    }

    const existingCredential = storage.credentials[index];

    // Merge updates with existing credential
    const updatedCredential: CredentialSet = {
      ...existingCredential,
      ...updates,
      id: existingCredential.id, // Preserve original ID
      createdAt: existingCredential.createdAt, // Preserve creation timestamp
      updatedAt: Date.now() // Update modification timestamp
    };

    // Trim string fields if they were updated
    if (updates.label !== undefined) {
      updatedCredential.label = updatedCredential.label.trim();
    }
    if (updates.accessKeyId !== undefined) {
      updatedCredential.accessKeyId = updatedCredential.accessKeyId.trim();
    }
    if (updates.accessKeySecret !== undefined) {
      updatedCredential.accessKeySecret = updatedCredential.accessKeySecret.trim();
    }
    if (updates.regionId !== undefined) {
      updatedCredential.regionId = updatedCredential.regionId.trim();
    }

    // Validate the updated credential (exclude current ID from uniqueness check)
    const validation = this.validateCredential(updatedCredential, id);
    if (!validation.valid) {
      throw new Error(`Validation failed: ${validation.errors.join(", ")}`);
    }

    // Update the credential in storage
    storage.credentials[index] = updatedCredential;

    // Save updated storage
    this.saveCredentials(storage);

    return updatedCredential;
  }

  /**
   * Delete a credential set
   * 
   * Removes the credential from storage. If the deleted credential was the
   * active credential, clears the active credential selection.
   * 
   * @param id - ID of the credential to delete
   * @throws Error if credential not found or storage operation fails
   */
  static deleteCredential(id: string): void {
    // Load current storage
    const storage = this.loadCredentials();

    // Find the credential to delete
    const index = storage.credentials.findIndex(cred => cred.id === id);
    if (index === -1) {
      throw new Error(`Credential with ID ${id} not found`);
    }

    // Remove the credential from the list
    storage.credentials.splice(index, 1);

    // If the deleted credential was active, clear the active credential
    if (storage.activeCredentialId === id) {
      storage.activeCredentialId = null;
    }

    // Save updated storage
    this.saveCredentials(storage);
  }

  /**
   * Get a specific credential by ID
   * 
   * @param id - ID of the credential to retrieve
   * @returns The CredentialSet if found, null otherwise
   */
  static getCredential(id: string): CredentialSet | null {
    try {
      const storage = this.loadCredentials();
      const credential = storage.credentials.find(cred => cred.id === id);
      return credential || null;
    } catch {
      // If we can't load credentials, return null
      return null;
    }
  }

  /**
   * Get the currently active credential
   * 
   * Retrieves the credential that is currently set as active. If no active
   * credential is set or the active credential ID doesn't exist in storage,
   * returns null.
   * 
   * @returns The active CredentialSet if one is set and exists, null otherwise
   */
  static getActiveCredential(): CredentialSet | null {
    try {
      const storage = this.loadCredentials();
      
      // If no active credential is set, return null
      if (!storage.activeCredentialId) {
        return null;
      }
      
      // Find and return the active credential
      const activeCredential = storage.credentials.find(
        cred => cred.id === storage.activeCredentialId
      );
      
      return activeCredential || null;
    } catch {
      // If we can't load credentials, return null
      return null;
    }
  }

  /**
   * Set the active credential
   * 
   * Sets the specified credential as the active credential and persists the
   * selection to storage. The active credential will be used for all billing
   * API requests.
   * 
   * @param id - ID of the credential to set as active
   * @throws Error if credential with the given ID doesn't exist or storage operation fails
   */
  static setActiveCredential(id: string): void {
    // Load current storage
    const storage = this.loadCredentials();
    
    // Verify the credential exists
    const credential = storage.credentials.find(cred => cred.id === id);
    if (!credential) {
      throw new Error(`Credential with ID ${id} not found`);
    }
    
    // Set as active credential
    storage.activeCredentialId = id;
    
    // Save updated storage
    this.saveCredentials(storage);
  }

  /**
   * Initialize the credential manager
   * 
   * Performs initialization tasks on application start:
   * 1. Checks for and migrates legacy credentials if present
   * 2. Loads existing credentials from storage
   * 3. Auto-selects the first credential if none is active
   * 
   * This method should be called once when the application starts.
   * 
   * @returns The initialized CredentialStorage
   */
  static initialize(): CredentialStorage {
    // Step 1: Attempt to migrate legacy credentials
    try {
      this.migrateLegacyCredentials();
    } catch (error) {
      // Log migration errors but don't fail initialization
      console.error("Failed to migrate legacy credentials:", error);
    }
    
    // Step 2: Load current credentials
    let storage: CredentialStorage;
    try {
      storage = this.loadCredentials();
    } catch (error) {
      // If loading fails, initialize with empty storage
      console.error("Failed to load credentials:", error);
      storage = {
        credentials: [],
        activeCredentialId: null,
        version: this.CURRENT_VERSION
      };
    }
    
    // Step 3: Auto-select first credential if none is active
    if (!storage.activeCredentialId && storage.credentials.length > 0) {
      storage.activeCredentialId = storage.credentials[0].id;
      
      // Persist the auto-selection
      try {
        this.saveCredentials(storage);
      } catch (error) {
        // Log save errors but don't fail initialization
        console.error("Failed to save auto-selected credential:", error);
      }
    }
    
    return storage;
  }

  /**
   * Generate a UUID v4
   * 
   * @returns A UUID v4 string
   */
  private static generateUUID(): string {
    // Use crypto.randomUUID if available (modern browsers)
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    
    // Fallback implementation for older browsers
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0;
      const v = c === "x" ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
}
