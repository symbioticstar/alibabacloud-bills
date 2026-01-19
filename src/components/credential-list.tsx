"use client"

import * as React from "react"
import { Check } from "lucide-react"
import { type CredentialSet } from "@/lib/credential-manager"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface CredentialListProps {
  credentials: CredentialSet[];
  activeCredentialId: string | null;
  onSelect: (id: string) => void;
  onEdit: (credential: CredentialSet) => void;
  onDelete: (id: string) => void;
  isLoading?: boolean;
}

/**
 * Mask a secret key by showing only the first 4 and last 4 characters
 * with asterisks in the middle
 * 
 * @param secret - The secret key to mask
 * @returns Masked secret key (e.g., "LTAI****xyz")
 */
function maskSecret(secret: string): string {
  if (secret.length <= 8) {
    // If secret is too short, just show asterisks
    return "****";
  }
  
  const first4 = secret.slice(0, 4);
  const last4 = secret.slice(-4);
  return `${first4}****${last4}`;
}

export function CredentialList({
  credentials,
  activeCredentialId,
  onSelect,
  onEdit,
  onDelete,
  isLoading = false
}: CredentialListProps) {
  // If no credentials, show empty state
  if (credentials.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>No accounts configured yet.</p>
        <p className="text-sm mt-2">Add an account to get started.</p>
      </div>
    );
  }

  return (
    <div 
      className="space-y-3"
      role="list"
      aria-label="Account credentials list"
    >
      {credentials.map((credential) => {
        const isActive = credential.id === activeCredentialId;
        
        return (
          <Card
            key={credential.id}
            className={isActive ? "border-primary" : ""}
            role="listitem"
            aria-label={`${credential.label}${isActive ? " (active)" : ""}`}
          >
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-base" id={`credential-${credential.id}-label`}>
                    {credential.label}
                  </CardTitle>
                  {isActive && (
                    <div
                      className="flex items-center gap-1 text-xs text-primary font-medium"
                      role="status"
                      aria-label="This is your active account"
                    >
                      <Check className="size-4" aria-hidden="true" />
                      <span>Active</span>
                    </div>
                  )}
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-3">
              {/* Credential details */}
              <div 
                className="space-y-2 text-sm"
                aria-labelledby={`credential-${credential.id}-label`}
              >
                <div className="flex gap-2">
                  <span className="text-muted-foreground min-w-[100px]" id={`credential-${credential.id}-keyid-label`}>
                    Access Key ID:
                  </span>
                  <span 
                    className="font-mono text-xs break-all"
                    aria-labelledby={`credential-${credential.id}-keyid-label`}
                  >
                    {credential.accessKeyId}
                  </span>
                </div>
                
                <div className="flex gap-2">
                  <span className="text-muted-foreground min-w-[100px]" id={`credential-${credential.id}-secret-label`}>
                    Secret Key:
                  </span>
                  <span 
                    className="font-mono text-xs"
                    aria-labelledby={`credential-${credential.id}-secret-label`}
                    aria-label={`Secret key masked for security: ${maskSecret(credential.accessKeySecret)}`}
                  >
                    {maskSecret(credential.accessKeySecret)}
                  </span>
                </div>
                
                <div className="flex gap-2">
                  <span className="text-muted-foreground min-w-[100px]" id={`credential-${credential.id}-region-label`}>
                    Region ID:
                  </span>
                  <span 
                    className="font-mono text-xs"
                    aria-labelledby={`credential-${credential.id}-region-label`}
                  >
                    {credential.regionId}
                  </span>
                </div>
              </div>

              {/* Action buttons */}
              <div 
                className="flex gap-2 pt-2"
                role="group"
                aria-label={`Actions for ${credential.label}`}
              >
                {!isActive && (
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => onSelect(credential.id)}
                    disabled={isLoading}
                    aria-label={`Set ${credential.label} as active account`}
                  >
                    Select
                  </Button>
                )}
                
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onEdit(credential)}
                  disabled={isLoading}
                  aria-label={`Edit ${credential.label} credentials`}
                >
                  Edit
                </Button>
                
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => onDelete(credential.id)}
                  disabled={isLoading}
                  aria-label={`Delete ${credential.label} account`}
                >
                  Delete
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
