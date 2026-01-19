# Design Document: Multi-Account Credentials

## Overview

This design extends the existing Alibaba Cloud billing query application to support multiple credential sets (Access Key/Secret Key pairs). The current implementation stores a single credential in localStorage using three separate keys. This design introduces a structured credential management system that stores multiple named credential sets, provides a UI for managing them, and maintains backward compatibility with existing single-credential storage.

The solution uses a centralized Credential Manager module that handles all credential operations, a React context for state management, and enhanced UI components for credential selection and management. The design ensures data persistence through localStorage while providing a smooth migration path for existing users.

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         UI Layer                             │
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │ Credential Form  │  │ Credential List  │                │
│  │  (Add/Edit)      │  │  (Select/Delete) │                │
│  └────────┬─────────┘  └────────┬─────────┘                │
│           │                      │                           │
│           └──────────┬───────────┘                           │
│                      │                                       │
│           ┌──────────▼──────────┐                           │
│           │ Credential Context  │                           │
│           │   (React Context)   │                           │
│           └──────────┬──────────┘                           │
└──────────────────────┼──────────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────────┐
│                   Business Logic Layer                       │
│           ┌────────────────────────────┐                    │
│           │   Credential Manager       │                    │
│           │  - CRUD operations         │                    │
│           │  - Validation              │                    │
│           │  - Migration               │                    │
│           │  - Active credential mgmt  │                    │
│           └──────────┬─────────────────┘                    │
└──────────────────────┼──────────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────────┐
│                   Storage Layer                              │
│           ┌────────────────────────────┐                    │
│           │   localStorage Adapter     │                    │
│           │  - Serialize/Deserialize   │                    │
│           │  - Legacy migration        │                    │
│           └────────────────────────────┘                    │
└─────────────────────────────────────────────────────────────┘
```

### Component Interaction Flow

1. **Initialization**: App loads → Credential Manager checks for legacy credentials → Migrates if needed → Loads all credential sets → Sets active credential
2. **Add Credential**: User fills form → UI validates → Credential Manager validates uniqueness → Saves to localStorage → Updates context
3. **Select Credential**: User selects from list → Credential Manager sets as active → Persists selection → UI updates to show active state
4. **Billing Query**: User initiates query → App retrieves active credential from context → Passes to API route → API executes with credentials

## Components and Interfaces

### 1. Credential Manager (`src/lib/credential-manager.ts`)

Core module responsible for all credential operations.

```typescript
interface CredentialSet {
  id: string;                    // Unique identifier (UUID)
  label: string;                 // User-friendly name
  accessKeyId: string;           // Alibaba Cloud Access Key ID
  accessKeySecret: string;       // Alibaba Cloud Secret Key
  regionId: string;              // Alibaba Cloud Region ID
  createdAt: number;             // Timestamp
  updatedAt: number;             // Timestamp
}

interface CredentialStorage {
  credentials: CredentialSet[];
  activeCredentialId: string | null;
  version: number;               // Schema version for future migrations
}

class CredentialManager {
  // Storage key for localStorage
  private static STORAGE_KEY = "aliyun:credentials:v2";
  
  // Legacy keys for migration
  private static LEGACY_KEYS = {
    accessKeyId: "aliyun:accessKeyId",
    accessKeySecret: "aliyun:accessKeySecret",
    regionId: "aliyun:regionId"
  };

  // Load all credentials from storage
  static loadCredentials(): CredentialStorage;
  
  // Save credentials to storage
  static saveCredentials(storage: CredentialStorage): void;
  
  // Add a new credential set
  static addCredential(credential: Omit<CredentialSet, "id" | "createdAt" | "updatedAt">): CredentialSet;
  
  // Update an existing credential set
  static updateCredential(id: string, updates: Partial<Omit<CredentialSet, "id" | "createdAt">>): CredentialSet;
  
  // Delete a credential set
  static deleteCredential(id: string): void;
  
  // Get a specific credential by ID
  static getCredential(id: string): CredentialSet | null;
  
  // Get the active credential
  static getActiveCredential(): CredentialSet | null;
  
  // Set the active credential
  static setActiveCredential(id: string): void;
  
  // Validate credential data
  static validateCredential(credential: Partial<CredentialSet>): { valid: boolean; errors: string[] };
  
  // Check if label is unique
  static isLabelUnique(label: string, excludeId?: string): boolean;
  
  // Migrate legacy credentials
  static migrateLegacyCredentials(): boolean;
  
  // Initialize storage (run on app start)
  static initialize(): CredentialStorage;
}
```

### 2. Credential Context (`src/lib/credential-context.tsx`)

React context for managing credential state across the application.

```typescript
interface CredentialContextValue {
  credentials: CredentialSet[];
  activeCredential: CredentialSet | null;
  addCredential: (credential: Omit<CredentialSet, "id" | "createdAt" | "updatedAt">) => void;
  updateCredential: (id: string, updates: Partial<Omit<CredentialSet, "id" | "createdAt">>) => void;
  deleteCredential: (id: string) => void;
  setActiveCredential: (id: string) => void;
  refreshCredentials: () => void;
}

export function CredentialProvider({ children }: { children: React.ReactNode }): JSX.Element;

export function useCredentials(): CredentialContextValue;
```

### 3. Credential Form Component (`src/components/credential-form.tsx`)

Form for adding or editing credentials.

```typescript
interface CredentialFormProps {
  mode: "add" | "edit";
  initialData?: CredentialSet;
  onSubmit: (data: Omit<CredentialSet, "id" | "createdAt" | "updatedAt">) => void;
  onCancel: () => void;
}

export function CredentialForm(props: CredentialFormProps): JSX.Element;
```

**Form Fields:**
- Label (text input, required, unique)
- Access Key ID (text input, required)
- Secret Key (password input, required)
- Region ID (text input or select, required, default: "cn-hangzhou")

**Validation:**
- All fields required
- Label must be unique
- Real-time validation feedback
- Submit disabled until valid

### 4. Credential List Component (`src/components/credential-list.tsx`)

Displays all credential sets with selection and management actions.

```typescript
interface CredentialListProps {
  credentials: CredentialSet[];
  activeCredentialId: string | null;
  onSelect: (id: string) => void;
  onEdit: (credential: CredentialSet) => void;
  onDelete: (id: string) => void;
}

export function CredentialList(props: CredentialListProps): JSX.Element;
```

**Display for each credential:**
- Label (prominent)
- Access Key ID (full)
- Secret Key (masked: shows first 4 and last 4 characters, e.g., "LTAI****xyz")
- Region ID
- Active indicator (checkmark or badge)
- Action buttons: Select, Edit, Delete

### 5. Credential Manager UI (`src/components/credential-manager-ui.tsx`)

Main component that orchestrates credential management UI.

```typescript
export function CredentialManagerUI(): JSX.Element;
```

**States:**
- **Empty State**: No credentials exist, shows add form
- **List State**: Shows credential list with "Add Account" button
- **Add State**: Shows add form
- **Edit State**: Shows edit form with selected credential data

**Layout:**
- Header with title and active credential indicator
- Credential list or form based on state
- Add button (when in list state)
- Confirmation dialog for delete operations

## Data Models

### CredentialSet

```typescript
interface CredentialSet {
  id: string;                    // UUID v4
  label: string;                 // 1-50 characters, unique
  accessKeyId: string;           // Alibaba Cloud format: LTAI*
  accessKeySecret: string;       // 30 characters
  regionId: string;              // e.g., "cn-hangzhou", "cn-shanghai"
  createdAt: number;             // Unix timestamp (milliseconds)
  updatedAt: number;             // Unix timestamp (milliseconds)
}
```

### CredentialStorage

```typescript
interface CredentialStorage {
  credentials: CredentialSet[];
  activeCredentialId: string | null;
  version: number;               // Current version: 1
}
```

### localStorage Structure

**New Format:**
```json
{
  "aliyun:credentials:v2": {
    "credentials": [
      {
        "id": "uuid-1",
        "label": "Production Account",
        "accessKeyId": "LTAI...",
        "accessKeySecret": "...",
        "regionId": "cn-hangzhou",
        "createdAt": 1234567890000,
        "updatedAt": 1234567890000
      }
    ],
    "activeCredentialId": "uuid-1",
    "version": 1
  }
}
```

**Legacy Format (to be migrated):**
```json
{
  "aliyun:accessKeyId": "LTAI...",
  "aliyun:accessKeySecret": "...",
  "aliyun:regionId": "cn-hangzhou"
}
```

## Migration Strategy

### Legacy Credential Detection and Migration

1. **On Application Start:**
   - Check if new storage key exists (`aliyun:credentials:v2`)
   - If not, check for legacy keys
   - If legacy keys exist, perform migration

2. **Migration Process:**
   ```typescript
   function migrateLegacyCredentials(): boolean {
     const accessKeyId = localStorage.getItem("aliyun:accessKeyId");
     const accessKeySecret = localStorage.getItem("aliyun:accessKeySecret");
     const regionId = localStorage.getItem("aliyun:regionId");
     
     if (!accessKeyId || !accessKeySecret || !regionId) {
       return false; // No legacy credentials
     }
     
     const migratedCredential: CredentialSet = {
       id: generateUUID(),
       label: "Default Account",
       accessKeyId,
       accessKeySecret,
       regionId,
       createdAt: Date.now(),
       updatedAt: Date.now()
     };
     
     const storage: CredentialStorage = {
       credentials: [migratedCredential],
       activeCredentialId: migratedCredential.id,
       version: 1
     };
     
     localStorage.setItem("aliyun:credentials:v2", JSON.stringify(storage));
     
     // Clean up legacy keys
     localStorage.removeItem("aliyun:accessKeyId");
     localStorage.removeItem("aliyun:accessKeySecret");
     localStorage.removeItem("aliyun:regionId");
     
     return true;
   }
   ```

3. **User Experience:**
   - Migration happens silently on first load
   - User sees their existing credential as "Default Account"
   - No data loss or re-entry required
   - User can rename "Default Account" if desired

## UI Integration

### Current Credentials Display Update

The existing credentials display (showing "已读取本地凭证" with a clear button) will be updated to:

1. **Show Active Credential:**
   - Display active credential label
   - Show masked credentials
   - Provide "Manage Accounts" button instead of just "Clear"

2. **Manage Accounts Modal/Panel:**
   - Opens credential manager UI
   - Shows all credentials
   - Allows add/edit/delete/select operations

### Billing Query Integration

No changes needed to API routes (`/api/billing/*`). The UI will:

1. Retrieve active credential from context
2. Pass credentials in POST body as before
3. Display error if no active credential is set

### Example UI Flow

```
┌─────────────────────────────────────────┐
│  Alibaba Cloud Billing Query            │
│                                          │
│  Active Account: Production Account ▼   │
│  [Manage Accounts]                       │
│                                          │
│  ┌────────────────────────────────────┐ │
│  │ Query Type: [Cash Coupons ▼]      │ │
│  │ [Query]                            │ │
│  └────────────────────────────────────┘ │
└─────────────────────────────────────────┘

Click "Manage Accounts" →

┌─────────────────────────────────────────┐
│  Manage Accounts                    [×]  │
│                                          │
│  ┌────────────────────────────────────┐ │
│  │ ✓ Production Account               │ │
│  │   LTAI****xyz | cn-hangzhou        │ │
│  │   [Edit] [Delete]                  │ │
│  ├────────────────────────────────────┤ │
│  │   Development Account              │ │
│  │   LTAI****abc | cn-shanghai        │ │
│  │   [Select] [Edit] [Delete]         │ │
│  └────────────────────────────────────┘ │
│                                          │
│  [+ Add Account]                         │
└─────────────────────────────────────────┘
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Credential Storage with Unique IDs

*For any* valid credential data (label, accessKeyId, accessKeySecret, regionId), when added to the Credential Manager, the credential should be stored in localStorage with a unique identifier that differs from all existing credential IDs.

**Validates: Requirements 1.1**

### Property 2: Credential Loading Completeness

*For any* set of credentials stored in localStorage, when the Credential Manager loads credentials, all stored credentials should be returned in the loaded list.

**Validates: Requirements 1.3**

### Property 3: Required Field Validation

*For any* credential data missing one or more required fields (accessKeyId, accessKeySecret, regionId, or label), the Credential Manager should reject the credential and return validation errors indicating which fields are missing.

**Validates: Requirements 1.5, 6.1, 6.2, 6.3, 6.4**

### Property 4: Label Uniqueness Validation

*For any* credential with a label that already exists in the credential list, the Credential Manager should reject the addition and return an error indicating the label must be unique.

**Validates: Requirements 6.4, 8.2**

### Property 5: Legacy Credential Migration

*For any* valid legacy credential stored in the old format (separate localStorage keys), when migration is executed, the new storage format should contain an equivalent credential with all the same field values, and the legacy keys should be removed from localStorage.

**Validates: Requirements 2.1, 2.3**

### Property 6: Credential Update Persistence

*For any* existing credential and any valid updates to its fields, when the update is applied, the stored credential should reflect all the changes while preserving the original ID and createdAt timestamp.

**Validates: Requirements 3.4**

### Property 7: Active Credential Selection Persistence

*For any* credential ID that is set as the active credential, when the Credential Manager is reloaded (simulating a browser session restart), the same credential ID should remain as the active credential.

**Validates: Requirements 4.4**

### Property 8: Auto-Selection of First Credential

*For any* non-empty credential list where no active credential is set, the Credential Manager should automatically set the first credential in the list as the active credential.

**Validates: Requirements 4.5**

### Property 9: Active Credential in API Requests

*For any* billing query initiated when an active credential is set, the API request payload should contain the accessKeyId, accessKeySecret, and regionId from the active credential.

**Validates: Requirements 5.1, 5.4**

### Property 10: Secret Key Masking in Display

*For any* credential displayed in the UI, the rendered secret key should be masked (showing only partial characters) and should not contain the complete original secret key value.

**Validates: Requirements 7.2**

### Property 11: Validation Error Messages

*For any* credential that fails validation, the error response should contain specific error messages indicating which fields are invalid or missing.

**Validates: Requirements 6.5**

### Property 12: Credential List Display Completeness

*For any* set of credentials in the Credential Manager, the UI should render all credential labels in the credential list, and the active credential should have a visual indicator distinguishing it from others.

**Validates: Requirements 4.1, 7.1, 7.4**

## Error Handling

### Storage Errors

**localStorage Unavailable:**
- Detect using try-catch around localStorage operations
- Display user-friendly error: "Unable to access browser storage. Please check your browser settings."
- Disable credential operations until storage is available
- Provide fallback: suggest using a different browser or enabling localStorage

**localStorage Full:**
- Catch QuotaExceededError
- Display error: "Storage is full. Please delete some credentials or clear browser data."
- Prevent adding new credentials
- Allow deletion of existing credentials to free space

**Corrupted Data:**
- Wrap JSON.parse in try-catch
- If parsing fails, log error and offer to reset
- Display: "Credential data is corrupted. Would you like to reset and start fresh?"
- Provide "Reset" button that clears storage and initializes empty state

### Validation Errors

**Missing Required Fields:**
- Check each field before submission
- Display inline errors next to invalid fields
- Examples:
  - "Label is required"
  - "Access Key ID is required"
  - "Secret Key is required"
  - "Region ID is required"

**Duplicate Label:**
- Check label uniqueness before adding/updating
- Display error: "An account with this label already exists. Please choose a different label."
- Highlight the label field

**Invalid Format:**
- Validate Access Key ID format (starts with "LTAI")
- Validate Secret Key length (30 characters)
- Display format-specific errors if validation fails

### API Errors

**No Active Credential:**
- Check before initiating billing query
- Display error: "Please select an account before querying."
- Highlight credential selector
- Prevent API call

**Invalid Credentials (API Response):**
- Catch 401/403 errors from Alibaba Cloud API
- Display: "The credentials for [Account Label] are invalid. Please check and update them."
- Provide "Edit Credentials" button
- Log error details for debugging

**Network Errors:**
- Catch network failures
- Display: "Unable to connect to Alibaba Cloud. Please check your internet connection."
- Provide "Retry" button

### UI State Errors

**Delete Active Credential:**
- Detect when deleting the active credential
- After deletion, check if other credentials exist
- If yes: automatically select the first remaining credential
- If no: clear active credential and show empty state

**Delete Last Credential:**
- After deletion, check if credential list is empty
- If empty: transition UI to empty state (show add form)
- Clear active credential ID

## Testing Strategy

### Dual Testing Approach

This feature requires both unit tests and property-based tests to ensure comprehensive coverage:

**Unit Tests** focus on:
- Specific examples of credential operations
- Edge cases (empty lists, single credential, etc.)
- Error conditions (storage failures, invalid data)
- UI component rendering and interactions
- Integration between components

**Property-Based Tests** focus on:
- Universal properties that hold for all inputs
- Validation logic across many generated inputs
- Data integrity across operations
- Round-trip operations (store/load, serialize/deserialize)

Both testing approaches are complementary and necessary for comprehensive coverage.

### Property-Based Testing Configuration

**Library Selection:**
- Use **fast-check** for TypeScript/JavaScript property-based testing
- Install: `pnpm add -D fast-check @types/fast-check`

**Test Configuration:**
- Each property test must run minimum 100 iterations
- Each test must reference its design document property
- Tag format: `// Feature: multi-account-credentials, Property {number}: {property_text}`

**Example Property Test Structure:**

```typescript
import fc from "fast-check";

// Feature: multi-account-credentials, Property 1: Credential Storage with Unique IDs
test("stored credentials have unique IDs", () => {
  fc.assert(
    fc.property(
      fc.array(credentialArbitrary(), { minLength: 2, maxLength: 10 }),
      (credentials) => {
        // Add all credentials
        credentials.forEach(cred => CredentialManager.addCredential(cred));
        
        // Load and check uniqueness
        const stored = CredentialManager.loadCredentials();
        const ids = stored.credentials.map(c => c.id);
        const uniqueIds = new Set(ids);
        
        expect(uniqueIds.size).toBe(ids.length);
      }
    ),
    { numRuns: 100 }
  );
});
```

### Unit Testing Strategy

**Credential Manager Tests:**
- Test adding a single credential
- Test updating a credential
- Test deleting a credential
- Test loading empty storage
- Test loading with corrupted data
- Test migration with valid legacy credentials
- Test migration with missing legacy fields
- Test validation with various invalid inputs
- Test label uniqueness checking

**React Component Tests:**
- Test CredentialForm renders all fields
- Test CredentialForm validation feedback
- Test CredentialForm submission
- Test CredentialList renders all credentials
- Test CredentialList shows active indicator
- Test CredentialList action buttons
- Test CredentialManagerUI state transitions
- Test delete confirmation dialog

**Integration Tests:**
- Test full flow: add credential → select → use in query
- Test full flow: edit credential → verify changes persist
- Test full flow: delete active credential → auto-select next
- Test migration flow: legacy credentials → new format
- Test error flow: storage failure → error display

### Test Data Generators

For property-based tests, create arbitraries for generating test data:

```typescript
// Arbitrary for generating valid credentials
function credentialArbitrary() {
  return fc.record({
    label: fc.string({ minLength: 1, maxLength: 50 }),
    accessKeyId: fc.string({ minLength: 16, maxLength: 30 }).map(s => "LTAI" + s),
    accessKeySecret: fc.string({ minLength: 30, maxLength: 30 }),
    regionId: fc.constantFrom("cn-hangzhou", "cn-shanghai", "cn-beijing", "cn-shenzhen")
  });
}

// Arbitrary for generating invalid credentials (missing fields)
function invalidCredentialArbitrary() {
  return fc.oneof(
    fc.record({ label: fc.constant(""), accessKeyId: fc.string(), accessKeySecret: fc.string(), regionId: fc.string() }),
    fc.record({ label: fc.string(), accessKeyId: fc.constant(""), accessKeySecret: fc.string(), regionId: fc.string() }),
    fc.record({ label: fc.string(), accessKeyId: fc.string(), accessKeySecret: fc.constant(""), regionId: fc.string() }),
    fc.record({ label: fc.string(), accessKeyId: fc.string(), accessKeySecret: fc.string(), regionId: fc.constant("") })
  );
}
```

### Testing Checklist

- [ ] All 12 correctness properties implemented as property-based tests
- [ ] Each property test runs 100+ iterations
- [ ] Unit tests cover all Credential Manager methods
- [ ] Unit tests cover all React components
- [ ] Integration tests cover critical user flows
- [ ] Error handling tests for all error scenarios
- [ ] Migration tests with various legacy data states
- [ ] UI tests verify visual feedback and state transitions
- [ ] All tests pass before considering feature complete
