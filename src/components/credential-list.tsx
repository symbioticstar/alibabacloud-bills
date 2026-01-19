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

/**
 * Truncate access key ID for display
 * Shows first 8 and last 4 characters with ellipsis in the middle
 * 
 * @param keyId - The access key ID to truncate
 * @returns Truncated key ID (e.g., "LTAI5tAB...xyz")
 */
function truncateKeyId(keyId: string): string {
  if (keyId.length <= 16) {
    return keyId;
  }
  
  const first8 = keyId.slice(0, 8);
  const last4 = keyId.slice(-4);
  return `${first8}...${last4}`;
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
        <p>尚未配置账户。</p>
        <p className="text-sm mt-2">添加账户以开始使用。</p>
      </div>
    );
  }

  return (
    <div 
      className="space-y-3"
      role="list"
      aria-label="账户凭证列表"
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
                      aria-label="当前使用的账户"
                    >
                      <Check className="size-4" aria-hidden="true" />
                      <span>当前</span>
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
                    访问密钥ID:
                  </span>
                  <span 
                    className="font-mono text-xs truncate max-w-[200px]"
                    aria-labelledby={`credential-${credential.id}-keyid-label`}
                    title={credential.accessKeyId}
                  >
                    {credential.accessKeyId}
                  </span>
                </div>
                
                <div className="flex gap-2">
                  <span className="text-muted-foreground min-w-[100px]" id={`credential-${credential.id}-secret-label`}>
                    访问密钥密码:
                  </span>
                  <span 
                    className="font-mono text-xs"
                    aria-labelledby={`credential-${credential.id}-secret-label`}
                    aria-label={`密钥已隐藏以保护安全: ${maskSecret(credential.accessKeySecret)}`}
                  >
                    {maskSecret(credential.accessKeySecret)}
                  </span>
                </div>
                
                <div className="flex gap-2">
                  <span className="text-muted-foreground min-w-[100px]" id={`credential-${credential.id}-region-label`}>
                    地域ID:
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
                aria-label={`${credential.label}的操作`}
              >
                {!isActive && (
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => onSelect(credential.id)}
                    disabled={isLoading}
                    aria-label={`切换到${credential.label}`}
                  >
                    切换
                  </Button>
                )}
                
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onEdit(credential)}
                  disabled={isLoading}
                  aria-label={`编辑${credential.label}凭证`}
                >
                  编辑
                </Button>
                
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => onDelete(credential.id)}
                  disabled={isLoading}
                  aria-label={`删除${credential.label}账户`}
                >
                  删除
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
