"use client"

import * as React from "react"
import { Plus, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { useCredentials } from "@/lib/credential-context"
import { type CredentialSet } from "@/lib/credential-manager"
import { CredentialForm } from "@/components/credential-form"
import { CredentialList } from "@/components/credential-list"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

/**
 * UI states for the credential manager
 */
type UIState = 
  | { type: "empty" }
  | { type: "list" }
  | { type: "add" }
  | { type: "edit"; credential: CredentialSet };

/**
 * CredentialManagerUI Component
 * 
 * Main component that orchestrates credential management UI.
 * Implements a state machine with the following states:
 * - empty: No credentials exist, shows add form
 * - list: Shows credential list with "Add Account" button
 * - add: Shows add form
 * - edit: Shows edit form with selected credential data
 * 
 * Handles all credential operations through the useCredentials context.
 * 
 * @example
 * ```tsx
 * <CredentialManagerUI />
 * ```
 */
export function CredentialManagerUI() {
  const {
    credentials,
    activeCredential,
    addCredential,
    updateCredential,
    deleteCredential,
    setActiveCredential
  } = useCredentials();

  // State machine for UI states
  const [uiState, setUIState] = React.useState<UIState>({ type: "empty" });

  // Delete confirmation dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [credentialToDelete, setCredentialToDelete] = React.useState<string | null>(null);

  // Loading state for async operations
  const [isLoading, setIsLoading] = React.useState(false);

  // Ref for focus management - return focus to the trigger element
  const addButtonRef = React.useRef<HTMLButtonElement>(null);
  const previousFocusRef = React.useRef<HTMLElement | null>(null);

  /**
   * Determine initial UI state based on credentials
   * If no credentials exist, show empty state (add form)
   * Otherwise, show list state
   */
  React.useEffect(() => {
    if (credentials.length === 0) {
      setUIState({ type: "empty" });
    } else if (uiState.type === "empty") {
      // Transition from empty to list when credentials are added
      setUIState({ type: "list" });
    }
  }, [credentials.length, uiState.type]);

  /**
   * Focus management: restore focus when returning to list state
   */
  React.useEffect(() => {
    if (uiState.type === "list" && previousFocusRef.current) {
      // Restore focus to the element that triggered the form
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [uiState.type]);

  /**
   * Keyboard navigation: Handle Escape key to cancel forms
   */
  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Only handle Escape in add/edit states
      if ((uiState.type === "add" || uiState.type === "edit") && event.key === "Escape") {
        // Don't interfere if the delete dialog is open
        if (!deleteDialogOpen) {
          event.preventDefault();
          handleFormCancel();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [uiState.type, deleteDialogOpen]);

  /**
   * Handle adding a new credential
   */
  const handleAddCredential = async (data: Parameters<typeof addCredential>[0]) => {
    setIsLoading(true);
    try {
      addCredential(data);
      // Show success toast
      toast.success("账户添加成功", {
        description: `${data.label}已添加到您的账户列表。`
      });
      // Transition back to list state after successful add
      setUIState({ type: "list" });
    } catch (error) {
      console.error("Failed to add credential:", error);
      toast.error("添加账户失败", {
        description: error instanceof Error ? error.message : "发生意外错误。"
      });
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle updating an existing credential
   */
  const handleUpdateCredential = async (id: string, data: Parameters<typeof updateCredential>[1]) => {
    setIsLoading(true);
    try {
      updateCredential(id, data);
      // Show success toast
      toast.success("账户更新成功", {
        description: `${data.label || "账户"}已更新。`
      });
      // Transition back to list state after successful update
      setUIState({ type: "list" });
    } catch (error) {
      console.error("Failed to update credential:", error);
      toast.error("更新账户失败", {
        description: error instanceof Error ? error.message : "发生意外错误。"
      });
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle delete button click - show confirmation dialog
   */
  const handleDeleteClick = (id: string) => {
    setCredentialToDelete(id);
    setDeleteDialogOpen(true);
  };

  /**
   * Handle confirmed deletion
   */
  const handleConfirmDelete = async () => {
    if (credentialToDelete) {
      setIsLoading(true);
      try {
        // Get the credential label before deletion for the toast message
        const credentialToDeleteObj = credentials.find(c => c.id === credentialToDelete);
        const deletedLabel = credentialToDeleteObj?.label || "账户";
        
        deleteCredential(credentialToDelete);
        
        // Show success toast
        toast.success("账户删除成功", {
          description: `${deletedLabel}已从您的账户列表中移除。`
        });
        
        setDeleteDialogOpen(false);
        setCredentialToDelete(null);
        
        // If we deleted the last credential, UI will automatically transition to empty state
        // via the useEffect above
      } catch (error) {
        console.error("Failed to delete credential:", error);
        toast.error("删除账户失败", {
          description: error instanceof Error ? error.message : "发生意外错误。"
        });
      } finally {
        setIsLoading(false);
      }
    }
  };

  /**
   * Handle cancel deletion
   */
  const handleCancelDelete = () => {
    setDeleteDialogOpen(false);
    setCredentialToDelete(null);
  };

  /**
   * Handle selecting a credential as active
   */
  const handleSelectCredential = (id: string) => {
    try {
      setActiveCredential(id);
      // Get the credential label for the toast message
      const selectedCredential = credentials.find(c => c.id === id);
      if (selectedCredential) {
        toast.success("已切换账户", {
          description: `已切换到${selectedCredential.label}。`
        });
      }
    } catch (error) {
      console.error("Failed to set active credential:", error);
      toast.error("切换账户失败", {
        description: error instanceof Error ? error.message : "发生意外错误。"
      });
    }
  };

  /**
   * Handle edit button click - transition to edit state
   */
  const handleEditClick = (credential: CredentialSet) => {
    // Store the current focus element to restore later
    previousFocusRef.current = document.activeElement as HTMLElement;
    setUIState({ type: "edit", credential });
  };

  /**
   * Handle cancel from add/edit form - transition back to list
   */
  const handleFormCancel = () => {
    setUIState({ type: "list" });
  };

  /**
   * Handle "Add Account" button click - transition to add state
   */
  const handleAddClick = () => {
    // Store the current focus element to restore later
    previousFocusRef.current = document.activeElement as HTMLElement;
    setUIState({ type: "add" });
  };

  /**
   * Render the appropriate UI based on current state
   */
  const renderContent = () => {
    switch (uiState.type) {
      case "empty":
        return (
          <div className="space-y-4" role="region" aria-label="账户设置">
            <div className="text-center py-4">
              <h3 className="text-lg font-semibold mb-2">尚未配置账户</h3>
              <p className="text-sm text-muted-foreground mb-6">
                添加您的第一个阿里云账户以开始使用。
              </p>
            </div>
            <CredentialForm
              mode="add"
              onSubmit={handleAddCredential}
              onCancel={() => {}} // No cancel in empty state
              isLoading={isLoading}
            />
          </div>
        );

      case "list":
        return (
          <div className="space-y-4" role="region" aria-label="账户管理">
            {/* Header with active credential indicator */}
            {activeCredential && (
              <div className="pb-2 border-b" role="status" aria-live="polite">
                <p className="text-sm text-muted-foreground">当前账户：</p>
                <p className="font-semibold" id="active-account-label">
                  {activeCredential.label}
                </p>
              </div>
            )}

            {/* Credential list */}
            <CredentialList
              credentials={credentials}
              activeCredentialId={activeCredential?.id || null}
              onSelect={handleSelectCredential}
              onEdit={handleEditClick}
              onDelete={handleDeleteClick}
              isLoading={isLoading}
            />

            {/* Add Account button */}
            <div className="pt-2">
              <Button
                ref={addButtonRef}
                onClick={handleAddClick}
                className="w-full"
                variant="outline"
                disabled={isLoading}
                aria-label="添加新账户"
              >
                <Plus className="size-4 mr-2" aria-hidden="true" />
                添加账户
              </Button>
            </div>
          </div>
        );

      case "add":
        return (
          <div className="space-y-4" role="region" aria-label="添加新账户">
            <div className="pb-2 border-b">
              <h3 className="text-lg font-semibold" id="add-account-heading">
                添加新账户
              </h3>
              <p className="text-sm text-muted-foreground">
                请在下方输入您的阿里云凭证。
              </p>
            </div>
            <CredentialForm
              mode="add"
              onSubmit={handleAddCredential}
              onCancel={handleFormCancel}
              isLoading={isLoading}
            />
          </div>
        );

      case "edit":
        return (
          <div className="space-y-4" role="region" aria-label="编辑账户">
            <div className="pb-2 border-b">
              <h3 className="text-lg font-semibold" id="edit-account-heading">
                编辑账户
              </h3>
              <p className="text-sm text-muted-foreground">
                更新{uiState.credential.label}的凭证。
              </p>
            </div>
            <CredentialForm
              mode="edit"
              initialData={uiState.credential}
              onSubmit={(data) => handleUpdateCredential(uiState.credential.id, data)}
              onCancel={handleFormCancel}
              isLoading={isLoading}
            />
          </div>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Main content area with smooth transitions */}
      <div 
        className="transition-opacity duration-200 ease-in-out" 
        style={{ opacity: isLoading ? 0.6 : 1 }}
        aria-busy={isLoading}
        aria-live="polite"
      >
        {renderContent()}
      </div>

      {/* Delete confirmation dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent aria-describedby="delete-dialog-description">
          <AlertDialogHeader>
            <AlertDialogTitle>删除账户？</AlertDialogTitle>
            <AlertDialogDescription id="delete-dialog-description">
              您确定要删除此账户吗？此操作无法撤销。
              {credentialToDelete === activeCredential?.id && (
                <span className="block mt-2 font-semibold text-destructive" role="alert">
                  这是您当前使用的账户。系统将自动切换到另一个账户。
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel 
              onClick={handleCancelDelete} 
              disabled={isLoading}
              aria-label="取消删除"
            >
              取消
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isLoading}
              aria-label="确认删除账户"
            >
              {isLoading && <Loader2 className="size-4 mr-2 animate-spin" aria-hidden="true" />}
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
