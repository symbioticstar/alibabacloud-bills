# Requirements Document

## Introduction

This document specifies the requirements for adding multi-account credential management to the Alibaba Cloud billing query application. The feature enables users to store, manage, and switch between multiple Alibaba Cloud account credentials (Access Key/Secret Key pairs) within a single interface, allowing them to query billing data across different accounts without repeatedly entering credentials.

## Glossary

- **Credential_Set**: A collection containing an Access Key ID, Secret Key, Region ID, and user-assigned label
- **Active_Credential**: The currently selected Credential_Set used for billing API queries
- **Credential_Manager**: The system component responsible for storing and retrieving Credential_Sets
- **Legacy_Credential**: The single credential stored in the previous implementation format
- **Billing_Query**: An API request to retrieve cash coupons, resource packages, or instance bills

## Requirements

### Requirement 1: Credential Storage

**User Story:** As a user, I want to store multiple Alibaba Cloud credential sets locally, so that I can manage multiple accounts without re-entering credentials.

#### Acceptance Criteria

1. WHEN a user adds a new Credential_Set, THE Credential_Manager SHALL store it in browser localStorage with a unique identifier
2. WHEN storing Credential_Sets, THE Credential_Manager SHALL encrypt or obfuscate sensitive data before persisting to localStorage
3. WHEN the application starts, THE Credential_Manager SHALL load all stored Credential_Sets from localStorage
4. THE Credential_Manager SHALL maintain a list of all Credential_Sets with their labels and identifiers
5. WHEN a Credential_Set is stored, THE Credential_Manager SHALL validate that all required fields (Access Key ID, Secret Key, Region ID, label) are present

### Requirement 2: Backward Compatibility

**User Story:** As an existing user, I want my current credentials to be automatically migrated, so that I don't lose access when upgrading.

#### Acceptance Criteria

1. WHEN the application detects Legacy_Credential in localStorage, THE Credential_Manager SHALL migrate it to the new multi-credential format
2. WHEN migrating Legacy_Credential, THE Credential_Manager SHALL assign a default label such as "Default Account"
3. WHEN migration is complete, THE Credential_Manager SHALL remove the Legacy_Credential keys from localStorage
4. IF no Legacy_Credential exists and no Credential_Sets exist, THEN THE Credential_Manager SHALL initialize with an empty credential list

### Requirement 3: Credential Management UI

**User Story:** As a user, I want a UI to add, edit, and delete credential sets, so that I can manage my accounts easily.

#### Acceptance Criteria

1. WHEN a user clicks an "Add Account" button, THE UI SHALL display a form to enter Access Key ID, Secret Key, Region ID, and account label
2. WHEN a user submits the add form with valid data, THE UI SHALL save the new Credential_Set and display it in the credential list
3. WHEN a user clicks edit on a Credential_Set, THE UI SHALL display a form pre-filled with that credential's data
4. WHEN a user saves edited credential data, THE Credential_Manager SHALL update the stored Credential_Set
5. WHEN a user clicks delete on a Credential_Set, THE UI SHALL prompt for confirmation before removing it
6. WHEN a Credential_Set is deleted and it was the Active_Credential, THE UI SHALL prompt the user to select a new Active_Credential

### Requirement 4: Credential Selection

**User Story:** As a user, I want to select which account to use for queries, so that I can switch between different Alibaba Cloud accounts.

#### Acceptance Criteria

1. WHEN multiple Credential_Sets exist, THE UI SHALL display a list or dropdown showing all available accounts by their labels
2. WHEN a user selects a Credential_Set from the list, THE Credential_Manager SHALL set it as the Active_Credential
3. WHEN an Active_Credential is selected, THE UI SHALL provide visual feedback indicating which account is currently active
4. THE Credential_Manager SHALL persist the Active_Credential selection across browser sessions
5. WHEN no Active_Credential is set and Credential_Sets exist, THE Credential_Manager SHALL automatically select the first available Credential_Set

### Requirement 5: Billing Query Integration

**User Story:** As a user, I want all billing queries to use my selected account credentials, so that I can retrieve data for the correct account.

#### Acceptance Criteria

1. WHEN a Billing_Query is initiated, THE application SHALL use the Active_Credential for the API request
2. WHEN no Active_Credential is set, THE application SHALL prevent Billing_Query execution and display an error message
3. WHEN a Billing_Query fails due to invalid credentials, THE application SHALL display a clear error message indicating credential issues
4. THE application SHALL include the Active_Credential's Access Key ID, Secret Key, and Region ID in all billing API requests

### Requirement 6: Data Validation

**User Story:** As a user, I want the system to validate my credentials, so that I can catch errors before making API calls.

#### Acceptance Criteria

1. WHEN a user enters a Credential_Set, THE Credential_Manager SHALL validate that the Access Key ID is not empty
2. WHEN a user enters a Credential_Set, THE Credential_Manager SHALL validate that the Secret Key is not empty
3. WHEN a user enters a Credential_Set, THE Credential_Manager SHALL validate that the Region ID is not empty
4. WHEN a user enters a Credential_Set, THE Credential_Manager SHALL validate that the label is not empty and is unique among existing Credential_Sets
5. IF validation fails, THEN THE UI SHALL display specific error messages indicating which fields are invalid

### Requirement 7: Credential Display

**User Story:** As a user, I want to see which account is currently active, so that I know which account's data I'm viewing.

#### Acceptance Criteria

1. WHEN an Active_Credential is set, THE UI SHALL display the account label prominently in the credentials section
2. WHEN displaying credentials, THE UI SHALL mask the Secret Key for security (showing only partial characters or asterisks)
3. WHEN displaying credentials, THE UI SHALL show the full Access Key ID and Region ID
4. THE UI SHALL provide a visual indicator (such as a checkmark or highlight) on the Active_Credential in the credential list

### Requirement 8: Error Handling

**User Story:** As a user, I want clear error messages when credential operations fail, so that I can understand and fix issues.

#### Acceptance Criteria

1. WHEN localStorage is unavailable or full, THE Credential_Manager SHALL display an error message and prevent credential operations
2. WHEN a user attempts to add a duplicate label, THE Credential_Manager SHALL reject the operation and display an error message
3. WHEN credential data is corrupted in localStorage, THE Credential_Manager SHALL handle the error gracefully and offer to reset credentials
4. IF all Credential_Sets are deleted, THEN THE UI SHALL display the initial credential entry form
