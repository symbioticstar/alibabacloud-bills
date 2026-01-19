"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { CredentialManager, CredentialSet, CredentialInput, CredentialUpdate } from "./credential-manager";

/**
 * Context value interface for credential management
 * 
 * Provides access to credentials state and operations throughout the application
 */
export interface CredentialContextValue {
  /** Array of all stored credential sets */
  credentials: CredentialSet[];
  /** The currently active credential, or null if none selected */
  activeCredential: CredentialSet | null;
  /** Add a new credential set */
  addCredential: (credential: CredentialInput) => void;
  /** Update an existing credential set */
  updateCredential: (id: string, updates: CredentialUpdate) => void;
  /** Delete a credential set */
  deleteCredential: (id: string) => void;
  /** Set the active credential by ID */
  setActiveCredential: (id: string) => void;
  /** Refresh credentials from storage (useful after external changes) */
  refreshCredentials: () => void;
}

/**
 * React Context for credential management
 */
const CredentialContext = createContext<CredentialContextValue | undefined>(undefined);

/**
 * Props for CredentialProvider component
 */
interface CredentialProviderProps {
  children: React.ReactNode;
}

/**
 * Credential Provider Component
 * 
 * Manages credential state and provides credential operations to child components
 * through React Context. Initializes credentials on mount by calling
 * CredentialManager.initialize() which handles legacy migration and auto-selection.
 * 
 * @example
 * ```tsx
 * <CredentialProvider>
 *   <App />
 * </CredentialProvider>
 * ```
 */
export function CredentialProvider({ children }: CredentialProviderProps): React.JSX.Element {
  // Initialize state with credentials from storage (only on client side)
  const [credentials, setCredentials] = useState<CredentialSet[]>(() => {
    // Skip initialization during SSR
    if (typeof window === "undefined") {
      return [];
    }
    
    try {
      const storage = CredentialManager.initialize();
      return storage.credentials;
    } catch (error) {
      console.error("Failed to initialize credentials:", error);
      return [];
    }
  });
  
  const [activeCredential, setActiveCredentialState] = useState<CredentialSet | null>(() => {
    // Skip initialization during SSR
    if (typeof window === "undefined") {
      return null;
    }
    
    try {
      return CredentialManager.getActiveCredential();
    } catch (error) {
      console.error("Failed to get active credential:", error);
      return null;
    }
  });

  /**
   * Load credentials from storage and update state
   */
  const loadCredentials = useCallback(() => {
    try {
      const storage = CredentialManager.loadCredentials();
      setCredentials(storage.credentials);
      
      // Find and set the active credential
      if (storage.activeCredentialId) {
        const active = storage.credentials.find(
          cred => cred.id === storage.activeCredentialId
        );
        setActiveCredentialState(active || null);
      } else {
        setActiveCredentialState(null);
      }
    } catch (error) {
      console.error("Failed to load credentials:", error);
      // Set empty state on error
      setCredentials([]);
      setActiveCredentialState(null);
    }
  }, []);

  /**
   * Add a new credential
   * Wraps CredentialManager.addCredential and updates state
   */
  const addCredential = useCallback((credential: CredentialInput) => {
    try {
      CredentialManager.addCredential(credential);
      loadCredentials();
    } catch (error) {
      console.error("Failed to add credential:", error);
      throw error; // Re-throw so UI can handle the error
    }
  }, [loadCredentials]);

  /**
   * Update an existing credential
   * Wraps CredentialManager.updateCredential and updates state
   */
  const updateCredential = useCallback((id: string, updates: CredentialUpdate) => {
    try {
      CredentialManager.updateCredential(id, updates);
      loadCredentials();
    } catch (error) {
      console.error("Failed to update credential:", error);
      throw error; // Re-throw so UI can handle the error
    }
  }, [loadCredentials]);

  /**
   * Delete a credential
   * Wraps CredentialManager.deleteCredential and updates state
   */
  const deleteCredential = useCallback((id: string) => {
    try {
      CredentialManager.deleteCredential(id);
      loadCredentials();
    } catch (error) {
      console.error("Failed to delete credential:", error);
      throw error; // Re-throw so UI can handle the error
    }
  }, [loadCredentials]);

  /**
   * Set the active credential
   * Wraps CredentialManager.setActiveCredential and updates state
   */
  const setActiveCredentialHandler = useCallback((id: string) => {
    try {
      CredentialManager.setActiveCredential(id);
      loadCredentials();
    } catch (error) {
      console.error("Failed to set active credential:", error);
      throw error; // Re-throw so UI can handle the error
    }
  }, [loadCredentials]);

  /**
   * Refresh credentials from storage
   * Useful when credentials might have been modified externally
   */
  const refreshCredentials = useCallback(() => {
    loadCredentials();
  }, [loadCredentials]);

  // Create context value
  const contextValue: CredentialContextValue = {
    credentials,
    activeCredential,
    addCredential,
    updateCredential,
    deleteCredential,
    setActiveCredential: setActiveCredentialHandler,
    refreshCredentials
  };

  return (
    <CredentialContext.Provider value={contextValue}>
      {children}
    </CredentialContext.Provider>
  );
}

/**
 * Hook to access credential context
 * 
 * Must be used within a CredentialProvider component.
 * 
 * @returns CredentialContextValue with credentials state and operations
 * @throws Error if used outside of CredentialProvider
 * 
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { credentials, activeCredential, addCredential } = useCredentials();
 *   
 *   return (
 *     <div>
 *       <p>Active: {activeCredential?.label}</p>
 *       <button onClick={() => addCredential({...})}>Add</button>
 *     </div>
 *   );
 * }
 * ```
 */
export function useCredentials(): CredentialContextValue {
  const context = useContext(CredentialContext);
  
  if (context === undefined) {
    throw new Error("useCredentials must be used within a CredentialProvider");
  }
  
  return context;
}
