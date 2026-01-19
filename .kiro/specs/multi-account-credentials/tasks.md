# Implementation Plan: Multi-Account Credentials

## Overview

This implementation plan breaks down the multi-account credentials feature into discrete coding tasks. The approach follows a bottom-up strategy: first implementing the core Credential Manager module, then the React context layer, followed by UI components, and finally integration with the existing application. Each task builds on previous work, with testing tasks placed close to implementation to catch errors early.

## Tasks

- [x] 1. Set up testing infrastructure
  - Install fast-check for property-based testing: `pnpm add -D fast-check @types/fast-check`
  - Install vitest and React testing utilities: `pnpm add -D vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom`
  - Create `vitest.config.ts` with React and jsdom configuration
  - Add test script to `package.json`: `"test": "vitest"`
  - Create test utilities file at `src/lib/test-utils.ts` with credential arbitraries for property-based tests
  - _Requirements: Testing Strategy_

- [ ] 2. Implement Credential Manager core module
  - [x] 2.1 Create TypeScript interfaces and types
    - Create `src/lib/credential-manager.ts`
    - Define `CredentialSet` interface with all fields (id, label, accessKeyId, accessKeySecret, regionId, createdAt, updatedAt)
    - Define `CredentialStorage` interface (credentials array, activeCredentialId, version)
    - Define validation result types
    - _Requirements: 1.1, 1.4_

  - [x] 2.2 Implement storage operations (load/save)
    - Implement `loadCredentials()` method to read from localStorage
    - Implement `saveCredentials()` method to write to localStorage
    - Add error handling for localStorage unavailable and JSON parse errors
    - _Requirements: 1.1, 1.3, 8.1, 8.3_

  - [ ]* 2.3 Write property test for credential loading
    - **Property 2: Credential Loading Completeness**
    - **Validates: Requirements 1.3**

  - [x] 2.4 Implement legacy credential migration
    - Implement `migrateLegacyCredentials()` method
    - Check for legacy keys in localStorage
    - Create new credential with "Default Account" label
    - Remove legacy keys after migration
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [ ]* 2.5 Write property test for migration
    - **Property 5: Legacy Credential Migration**
    - **Validates: Requirements 2.1, 2.3**

  - [ ]* 2.6 Write unit test for default label assignment
    - Test that migrated credential gets "Default Account" label
    - _Requirements: 2.2_

  - [ ]* 2.7 Write unit test for empty initialization
    - Test that initialization with no legacy or existing credentials returns empty list
    - _Requirements: 2.4_

  - [x] 2.8 Implement credential validation
    - Implement `validateCredential()` method
    - Check all required fields are present and non-empty
    - Check label uniqueness with `isLabelUnique()` helper
    - Return validation errors with specific field messages
    - _Requirements: 1.5, 6.1, 6.2, 6.3, 6.4, 6.5_

  - [ ]* 2.9 Write property test for required field validation
    - **Property 3: Required Field Validation**
    - **Validates: Requirements 1.5, 6.1, 6.2, 6.3, 6.4**

  - [ ]* 2.10 Write property test for label uniqueness
    - **Property 4: Label Uniqueness Validation**
    - **Validates: Requirements 6.4, 8.2**

  - [ ]* 2.11 Write property test for validation error messages
    - **Property 11: Validation Error Messages**
    - **Validates: Requirements 6.5**

  - [x] 2.12 Implement CRUD operations
    - Implement `addCredential()` - generate UUID, set timestamps, validate, save
    - Implement `updateCredential()` - preserve id and createdAt, update updatedAt, validate, save
    - Implement `deleteCredential()` - remove from list, handle active credential cleanup
    - Implement `getCredential()` - retrieve by ID
    - _Requirements: 1.1, 3.2, 3.4, 3.6_

  - [ ]* 2.13 Write property test for credential storage with unique IDs
    - **Property 1: Credential Storage with Unique IDs**
    - **Validates: Requirements 1.1**

  - [ ]* 2.14 Write property test for credential update persistence
    - **Property 6: Credential Update Persistence**
    - **Validates: Requirements 3.4**

  - [x] 2.15 Implement active credential management
    - Implement `getActiveCredential()` - retrieve active credential by ID
    - Implement `setActiveCredential()` - set active ID and persist to storage
    - Implement auto-selection logic in `initialize()` - select first if none active
    - _Requirements: 4.2, 4.4, 4.5_

  - [ ]* 2.16 Write property test for active credential persistence
    - **Property 7: Active Credential Selection Persistence**
    - **Validates: Requirements 4.4**

  - [ ]* 2.17 Write property test for auto-selection
    - **Property 8: Auto-Selection of First Credential**
    - **Validates: Requirements 4.5**

  - [x] 2.18 Implement initialization method
    - Implement `initialize()` method that runs on app start
    - Check for and migrate legacy credentials
    - Load existing credentials
    - Set active credential (auto-select if needed)
    - Return initialized storage
    - _Requirements: 2.1, 2.4, 4.5_

- [x] 3. Checkpoint - Ensure Credential Manager tests pass
  - Run `pnpm test` and verify all Credential Manager tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. Implement React Context for credential state management
  - [x] 4.1 Create Credential Context
    - Create `src/lib/credential-context.tsx`
    - Define `CredentialContextValue` interface
    - Implement `CredentialProvider` component with useState for credentials and active credential
    - Initialize state by calling `CredentialManager.initialize()` in useEffect
    - Implement context methods that wrap Credential Manager operations
    - Implement `useCredentials()` hook
    - _Requirements: 1.3, 4.2_

  - [ ]* 4.2 Write unit tests for Credential Context
    - Test provider initialization
    - Test context methods update state correctly
    - Test useCredentials hook returns correct values
    - _Requirements: 1.3, 4.2_

- [ ] 5. Implement UI components
  - [x] 5.1 Create CredentialForm component
    - Create `src/components/credential-form.tsx`
    - Implement form with fields: label, accessKeyId, accessKeySecret, regionId
    - Add real-time validation using Credential Manager validation
    - Display inline error messages for invalid fields
    - Handle both "add" and "edit" modes
    - Pre-fill form in edit mode
    - Use shadcn/ui form components (Input, Button, Label)
    - _Requirements: 3.1, 3.2, 3.3, 6.5_

  - [ ]* 5.2 Write unit tests for CredentialForm
    - Test form renders all fields
    - Test validation feedback displays
    - Test submit with valid data
    - Test submit with invalid data
    - Test edit mode pre-fills data
    - _Requirements: 3.1, 3.2, 3.3_

  - [x] 5.3 Create CredentialList component
    - Create `src/components/credential-list.tsx`
    - Display all credentials with label, accessKeyId (full), accessKeySecret (masked), regionId
    - Implement secret key masking (show first 4 and last 4 chars with **** in middle)
    - Show active indicator (checkmark icon) on active credential
    - Add action buttons: Select, Edit, Delete for each credential
    - Use shadcn/ui components (Card, Button, Badge)
    - _Requirements: 4.1, 7.1, 7.2, 7.3, 7.4_

  - [ ]* 5.4 Write property test for secret key masking
    - **Property 10: Secret Key Masking in Display**
    - **Validates: Requirements 7.2**

  - [ ]* 5.5 Write property test for credential list display
    - **Property 12: Credential List Display Completeness**
    - **Validates: Requirements 4.1, 7.1, 7.4**

  - [ ]* 5.6 Write unit tests for CredentialList
    - Test renders all credentials
    - Test active indicator shows on correct credential
    - Test action buttons trigger callbacks
    - Test secret masking format
    - _Requirements: 4.1, 7.2, 7.4_

  - [x] 5.4 Create CredentialManagerUI component
    - Create `src/components/credential-manager-ui.tsx`
    - Implement state machine for UI states: empty, list, add, edit
    - Show CredentialForm in empty/add/edit states
    - Show CredentialList in list state
    - Add "Add Account" button in list state
    - Implement delete confirmation dialog using shadcn/ui AlertDialog
    - Handle state transitions between add/edit/list
    - Wire up all callbacks to useCredentials context methods
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 8.4_

  - [ ]* 5.5 Write unit tests for CredentialManagerUI
    - Test empty state shows add form
    - Test list state shows credential list
    - Test add button transitions to add state
    - Test edit button transitions to edit state
    - Test delete shows confirmation dialog
    - Test delete active credential handling
    - _Requirements: 3.5, 3.6, 8.4_

- [x] 6. Checkpoint - Ensure UI component tests pass
  - Run `pnpm test` and verify all UI component tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Integrate with existing application
  - [x] 7.1 Wrap app with CredentialProvider
    - Update `src/app/layout.tsx` to wrap children with CredentialProvider
    - Ensure provider is inside any other providers but outside page content
    - _Requirements: 1.3_

  - [x] 7.2 Update existing credentials display
    - Locate the existing credentials display component (shows "已读取本地凭证")
    - Replace with new display showing active credential label
    - Add "Manage Accounts" button that opens CredentialManagerUI in a modal/dialog
    - Use shadcn/ui Dialog component for modal
    - Show masked credentials in the display
    - _Requirements: 7.1, 7.2, 7.3_

  - [x] 7.3 Update billing query integration
    - Locate where billing queries are initiated (likely in page components)
    - Use `useCredentials()` hook to get active credential
    - Check if active credential exists before allowing query
    - Display error message if no active credential: "Please select an account before querying."
    - Pass active credential's accessKeyId, accessKeySecret, regionId to API routes
    - _Requirements: 5.1, 5.2, 5.4_

  - [ ]* 7.4 Write property test for active credential in API requests
    - **Property 9: Active Credential in API Requests**
    - **Validates: Requirements 5.1, 5.4**

  - [ ]* 7.5 Write unit test for no active credential error
    - Test that query is prevented when no active credential
    - Test error message displays
    - _Requirements: 5.2_

  - [ ]* 7.6 Write unit test for API credential error handling
    - Test that 401/403 errors show credential error message
    - _Requirements: 5.3_

  - [x] 7.7 Add error handling for API responses
    - Catch 401/403 errors from billing API routes
    - Display error message: "The credentials for [Account Label] are invalid. Please check and update them."
    - Provide button to open credential manager in edit mode
    - _Requirements: 5.3_

- [ ] 8. Integration testing and polish
  - [ ]* 8.1 Write integration test for full add-select-query flow
    - Test adding a credential, selecting it, and using it in a query
    - _Requirements: 1.1, 4.2, 5.1_

  - [ ]* 8.2 Write integration test for edit flow
    - Test editing a credential and verifying changes persist
    - _Requirements: 3.4_

  - [ ]* 8.3 Write integration test for delete active credential flow
    - Test deleting active credential and auto-selection of next
    - _Requirements: 3.6, 4.5_

  - [ ]* 8.4 Write integration test for migration flow
    - Test that legacy credentials are migrated on first load
    - _Requirements: 2.1, 2.2, 2.3_

  - [x] 8.5 Add loading states and transitions
    - Add loading spinners during credential operations
    - Add success toast notifications for add/edit/delete operations
    - Add smooth transitions between UI states
    - Use shadcn/ui Toast component
    - _Requirements: User Experience_

  - [x] 8.6 Add keyboard navigation and accessibility
    - Ensure all interactive elements are keyboard accessible
    - Add proper ARIA labels to form fields and buttons
    - Test with screen reader
    - Add focus management for modals
    - _Requirements: Accessibility_

- [x] 9. Final checkpoint - Ensure all tests pass
  - Run `pnpm test` to verify all tests pass
  - Run `pnpm build` to ensure no TypeScript errors
  - Run `pnpm lint` to ensure code style compliance
  - Test manually in browser: add, edit, delete, select credentials
  - Test migration by setting legacy credentials in localStorage
  - Test all three billing query types with multiple accounts
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties with 100+ iterations
- Unit tests validate specific examples and edge cases
- Integration tests validate end-to-end user flows
- The implementation follows a bottom-up approach: core logic → state management → UI → integration
