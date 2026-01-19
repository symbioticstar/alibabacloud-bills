# Manual Testing Checklist for Multi-Account Credentials

## Test Environment
- Development server: `pnpm dev` (running on http://localhost:3000)
- Browser: Chrome/Firefox/Safari with DevTools open
- localStorage inspector: DevTools > Application > Local Storage

## Pre-Test Setup

### Clear localStorage (for fresh start)
```javascript
// Run in browser console
localStorage.clear();
location.reload();
```

## Test 1: First-Time User Experience (Empty State)

**Expected Behavior:** User should see credential entry form

- [ ] Open http://localhost:3000
- [ ] Verify "Manage Accounts" button is visible
- [ ] Click "Manage Accounts"
- [ ] Verify modal/dialog opens
- [ ] Verify empty state shows credential form
- [ ] Verify form has fields: Label, Access Key ID, Secret Key, Region ID

## Test 2: Add First Credential

**Expected Behavior:** Credential should be saved and set as active

- [ ] Fill in the form:
  - Label: "Test Account 1"
  - Access Key ID: "LTAI5tTestKey123456"
  - Secret Key: "TestSecret123456789012345678"
  - Region ID: "cn-hangzhou"
- [ ] Click "Add Account" button
- [ ] Verify success toast/notification appears
- [ ] Verify credential appears in the list
- [ ] Verify credential is marked as active (checkmark/badge)
- [ ] Verify secret key is masked (e.g., "Test****5678")
- [ ] Close the modal
- [ ] Verify active credential label shows in main UI

## Test 3: Add Second Credential

**Expected Behavior:** Second credential should be added but not active

- [ ] Open "Manage Accounts" again
- [ ] Click "+ Add Account" button
- [ ] Fill in the form:
  - Label: "Test Account 2"
  - Access Key ID: "LTAI5tTestKey789012"
  - Secret Key: "TestSecret234567890123456789"
  - Region ID: "cn-shanghai"
- [ ] Click "Add Account"
- [ ] Verify both credentials appear in list
- [ ] Verify first credential is still active
- [ ] Verify second credential has "Select" button

## Test 4: Switch Active Credential

**Expected Behavior:** Active credential should change

- [ ] Click "Select" button on second credential
- [ ] Verify second credential now shows as active
- [ ] Verify first credential now shows "Select" button
- [ ] Close modal
- [ ] Verify main UI shows "Test Account 2" as active

## Test 5: Edit Credential

**Expected Behavior:** Credential should be updated

- [ ] Open "Manage Accounts"
- [ ] Click "Edit" button on first credential
- [ ] Verify form is pre-filled with credential data
- [ ] Change label to "Production Account"
- [ ] Click "Save Changes"
- [ ] Verify credential list shows updated label
- [ ] Verify credential ID remains the same (check localStorage)

## Test 6: Validation - Duplicate Label

**Expected Behavior:** Should prevent duplicate labels

- [ ] Try to edit a credential to use an existing label
- [ ] Verify error message appears: "An account with this label already exists"
- [ ] Verify save button is disabled or save fails

## Test 7: Validation - Empty Fields

**Expected Behavior:** Should require all fields

- [ ] Click "+ Add Account"
- [ ] Try to submit with empty fields
- [ ] Verify error messages appear for each required field
- [ ] Fill in only Label, leave others empty
- [ ] Verify specific error messages for missing fields

## Test 8: Delete Non-Active Credential

**Expected Behavior:** Credential should be deleted, active unchanged

- [ ] Open "Manage Accounts"
- [ ] Click "Delete" on non-active credential
- [ ] Verify confirmation dialog appears
- [ ] Click "Confirm" or "Delete"
- [ ] Verify credential is removed from list
- [ ] Verify active credential remains unchanged

## Test 9: Delete Active Credential (with others remaining)

**Expected Behavior:** Should auto-select next credential

- [ ] Ensure you have at least 2 credentials
- [ ] Delete the active credential
- [ ] Confirm deletion
- [ ] Verify credential is removed
- [ ] Verify another credential is automatically selected as active
- [ ] Verify main UI updates to show new active credential

## Test 10: Delete Last Credential

**Expected Behavior:** Should return to empty state

- [ ] Delete all credentials except one
- [ ] Delete the last credential
- [ ] Verify empty state appears (credential form)
- [ ] Verify no active credential in main UI

## Test 11: Billing Query with Active Credential

**Expected Behavior:** Query should use active credential

- [ ] Add a valid Alibaba Cloud credential
- [ ] Select it as active
- [ ] Close credential manager
- [ ] Select a query type (e.g., "Cash Coupons")
- [ ] Click "Query" button
- [ ] Verify query executes (check Network tab in DevTools)
- [ ] Verify request includes accessKeyId, accessKeySecret, regionId

## Test 12: Billing Query without Active Credential

**Expected Behavior:** Should show error message

- [ ] Delete all credentials (or clear localStorage)
- [ ] Try to execute a billing query
- [ ] Verify error message: "Please select an account before querying"
- [ ] Verify query is prevented

## Test 13: Test All Three Billing Query Types

**Expected Behavior:** All query types should work with credentials

- [ ] Add a valid credential and set as active
- [ ] Test "Cash Coupons" query
- [ ] Test "Resource Packages" query
- [ ] Test "Instance Bill" query
- [ ] Verify each query uses the active credential
- [ ] Switch to different credential
- [ ] Repeat queries to verify new credential is used

## Test 14: Legacy Credential Migration

**Expected Behavior:** Old format should migrate to new format

### Setup:
```javascript
// Run in browser console to set legacy credentials
localStorage.setItem("aliyun:accessKeyId", "LTAI5tLegacyKey123");
localStorage.setItem("aliyun:accessKeySecret", "LegacySecret12345678901234567890");
localStorage.setItem("aliyun:regionId", "cn-hangzhou");
location.reload();
```

### Test:
- [ ] Reload the page
- [ ] Open "Manage Accounts"
- [ ] Verify credential appears with label "Default Account"
- [ ] Verify it's set as active
- [ ] Open DevTools > Application > Local Storage
- [ ] Verify old keys are removed:
  - `aliyun:accessKeyId` (should not exist)
  - `aliyun:accessKeySecret` (should not exist)
  - `aliyun:regionId` (should not exist)
- [ ] Verify new key exists: `aliyun:credentials:v2`
- [ ] Inspect the new key's value (should be JSON with credentials array)

## Test 15: localStorage Persistence

**Expected Behavior:** Credentials should persist across sessions

- [ ] Add 2-3 credentials
- [ ] Set one as active
- [ ] Note which one is active
- [ ] Close browser tab
- [ ] Open new tab to http://localhost:3000
- [ ] Verify all credentials are still present
- [ ] Verify same credential is still active

## Test 16: Secret Key Masking

**Expected Behavior:** Secret keys should be masked in UI

- [ ] Open "Manage Accounts"
- [ ] For each credential, verify secret key display:
  - Should show first 4 characters
  - Should show "****" in middle
  - Should show last 4 characters
  - Example: "Test****5678"
- [ ] Verify full secret is NOT visible anywhere in UI
- [ ] Check DevTools Elements tab to ensure secret isn't in DOM

## Test 17: Invalid Credentials Error Handling

**Expected Behavior:** Should show helpful error for invalid credentials

- [ ] Add a credential with invalid/fake keys
- [ ] Set it as active
- [ ] Try to execute a billing query
- [ ] Verify API returns error (401/403)
- [ ] Verify error message shows: "The credentials for [Account Label] are invalid"
- [ ] Verify option to edit credentials is provided

## Test 18: Keyboard Navigation & Accessibility

**Expected Behavior:** All features should be keyboard accessible

- [ ] Use Tab key to navigate through credential manager
- [ ] Verify all buttons are focusable
- [ ] Verify form fields are focusable
- [ ] Press Enter on "Add Account" button (should submit)
- [ ] Press Escape in modal (should close)
- [ ] Verify focus returns to trigger button after modal closes

## Test 19: Responsive Design

**Expected Behavior:** UI should work on different screen sizes

- [ ] Test on desktop (1920x1080)
- [ ] Test on tablet (768x1024)
- [ ] Test on mobile (375x667)
- [ ] Verify credential list is readable
- [ ] Verify forms are usable
- [ ] Verify buttons are clickable

## Test 20: Concurrent Tab Behavior

**Expected Behavior:** Changes should reflect across tabs (with refresh)

- [ ] Open app in two browser tabs
- [ ] In Tab 1: Add a credential
- [ ] In Tab 2: Refresh page
- [ ] Verify new credential appears in Tab 2
- [ ] In Tab 2: Delete a credential
- [ ] In Tab 1: Refresh page
- [ ] Verify credential is gone in Tab 1

## localStorage Data Structure Verification

After adding credentials, inspect localStorage:

```javascript
// Run in browser console
const data = JSON.parse(localStorage.getItem("aliyun:credentials:v2"));
console.log(data);
```

**Expected Structure:**
```json
{
  "credentials": [
    {
      "id": "uuid-string",
      "label": "Account Label",
      "accessKeyId": "LTAI...",
      "accessKeySecret": "...",
      "regionId": "cn-hangzhou",
      "createdAt": 1234567890000,
      "updatedAt": 1234567890000
    }
  ],
  "activeCredentialId": "uuid-string",
  "version": 1
}
```

## Summary Checklist

- [ ] All automated tests pass (`pnpm test`)
- [ ] Build succeeds (`pnpm build`)
- [ ] Lint passes (`pnpm lint`)
- [ ] Can add credentials
- [ ] Can edit credentials
- [ ] Can delete credentials
- [ ] Can select active credential
- [ ] Active credential persists across sessions
- [ ] Legacy credentials migrate correctly
- [ ] All three billing query types work
- [ ] Validation prevents invalid data
- [ ] Secret keys are properly masked
- [ ] Error messages are clear and helpful
- [ ] UI is responsive and accessible
- [ ] No console errors during normal operation

## Known Issues / Notes

_Document any issues found during testing here_

---

**Testing Date:** _____________
**Tested By:** _____________
**Browser/Version:** _____________
**Result:** ☐ Pass ☐ Fail ☐ Partial
