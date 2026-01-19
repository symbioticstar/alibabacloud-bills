"use client"

import * as React from "react"
import { Loader2 } from "lucide-react"
import { CredentialManager, type CredentialSet, type CredentialInput } from "@/lib/credential-manager"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface CredentialFormProps {
  mode: "add" | "edit";
  initialData?: CredentialSet;
  onSubmit: (data: CredentialInput) => void | Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

interface FormData {
  label: string;
  accessKeyId: string;
  accessKeySecret: string;
  regionId: string;
}

interface FormErrors {
  label?: string;
  accessKeyId?: string;
  accessKeySecret?: string;
  regionId?: string;
}

export function CredentialForm({ mode, initialData, onSubmit, onCancel, isLoading = false }: CredentialFormProps) {
  // Initialize form data from initialData in edit mode, or empty in add mode
  const [formData, setFormData] = React.useState<FormData>({
    label: initialData?.label || "",
    accessKeyId: initialData?.accessKeyId || "",
    accessKeySecret: initialData?.accessKeySecret || "",
    regionId: initialData?.regionId || "cn-hangzhou"
  });

  const [errors, setErrors] = React.useState<FormErrors>({});
  const [touched, setTouched] = React.useState<Record<keyof FormData, boolean>>({
    label: false,
    accessKeyId: false,
    accessKeySecret: false,
    regionId: false
  });

  // Validate form data in real-time
  const validateForm = React.useCallback((data: FormData): FormErrors => {
    const fieldErrors: FormErrors = {};

    // Validate using Credential Manager
    const validation = CredentialManager.validateCredential(
      data,
      mode === "edit" ? initialData?.id : undefined
    );

    if (!validation.valid) {
      // Map validation errors to specific fields
      validation.errors.forEach(error => {
        if (error.includes("Label")) {
          fieldErrors.label = error;
        } else if (error.includes("Access Key ID")) {
          fieldErrors.accessKeyId = error;
        } else if (error.includes("Secret Key")) {
          fieldErrors.accessKeySecret = error;
        } else if (error.includes("Region ID")) {
          fieldErrors.regionId = error;
        }
      });
    }

    return fieldErrors;
  }, [mode, initialData?.id]);

  // Validate on form data change
  React.useEffect(() => {
    const fieldErrors = validateForm(formData);
    setErrors(fieldErrors);
  }, [formData, validateForm]);

  // Handle field change
  const handleFieldChange = (field: keyof FormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Handle field blur (mark as touched)
  const handleFieldBlur = (field: keyof FormData) => {
    setTouched(prev => ({
      ...prev,
      [field]: true
    }));
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Mark all fields as touched
    setTouched({
      label: true,
      accessKeyId: true,
      accessKeySecret: true,
      regionId: true
    });

    // Validate form
    const fieldErrors = validateForm(formData);
    
    if (Object.keys(fieldErrors).length === 0) {
      // Form is valid, submit
      await onSubmit(formData);
    }
  };

  // Check if form is valid
  const isFormValid = Object.keys(errors).length === 0;
  const isSubmitDisabled = !isFormValid || isLoading;

  // Focus management - focus first field on mount
  const firstFieldRef = React.useRef<HTMLInputElement>(null);
  
  React.useEffect(() => {
    // Focus the first field when the form is mounted
    firstFieldRef.current?.focus();
  }, []);

  return (
    <form 
      onSubmit={handleSubmit} 
      className="space-y-4"
      aria-label={mode === "add" ? "Add new account form" : "Edit account form"}
    >
      <div className="space-y-2">
        <Label htmlFor="label">
          Account Label <span className="text-destructive" aria-label="required">*</span>
        </Label>
        <Input
          ref={firstFieldRef}
          id="label"
          type="text"
          value={formData.label}
          onChange={(e) => handleFieldChange("label", e.target.value)}
          onBlur={() => handleFieldBlur("label")}
          placeholder="e.g., Production Account"
          aria-invalid={touched.label && !!errors.label}
          aria-describedby={touched.label && errors.label ? "label-error" : undefined}
          aria-required="true"
          disabled={isLoading}
        />
        {touched.label && errors.label && (
          <p id="label-error" className="text-sm text-destructive" role="alert">
            {errors.label}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="accessKeyId">
          Access Key ID <span className="text-destructive" aria-label="required">*</span>
        </Label>
        <Input
          id="accessKeyId"
          type="text"
          value={formData.accessKeyId}
          onChange={(e) => handleFieldChange("accessKeyId", e.target.value)}
          onBlur={() => handleFieldBlur("accessKeyId")}
          placeholder="LTAI..."
          aria-invalid={touched.accessKeyId && !!errors.accessKeyId}
          aria-describedby={touched.accessKeyId && errors.accessKeyId ? "accessKeyId-error" : undefined}
          aria-required="true"
          disabled={isLoading}
        />
        {touched.accessKeyId && errors.accessKeyId && (
          <p id="accessKeyId-error" className="text-sm text-destructive" role="alert">
            {errors.accessKeyId}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="accessKeySecret">
          Secret Key <span className="text-destructive" aria-label="required">*</span>
        </Label>
        <Input
          id="accessKeySecret"
          type="password"
          value={formData.accessKeySecret}
          onChange={(e) => handleFieldChange("accessKeySecret", e.target.value)}
          onBlur={() => handleFieldBlur("accessKeySecret")}
          placeholder="Enter your secret key"
          aria-invalid={touched.accessKeySecret && !!errors.accessKeySecret}
          aria-describedby={touched.accessKeySecret && errors.accessKeySecret ? "accessKeySecret-error" : undefined}
          aria-required="true"
          disabled={isLoading}
        />
        {touched.accessKeySecret && errors.accessKeySecret && (
          <p id="accessKeySecret-error" className="text-sm text-destructive" role="alert">
            {errors.accessKeySecret}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="regionId">
          Region ID <span className="text-destructive" aria-label="required">*</span>
        </Label>
        <Input
          id="regionId"
          type="text"
          value={formData.regionId}
          onChange={(e) => handleFieldChange("regionId", e.target.value)}
          onBlur={() => handleFieldBlur("regionId")}
          placeholder="cn-hangzhou"
          aria-invalid={touched.regionId && !!errors.regionId}
          aria-describedby={touched.regionId && errors.regionId ? "regionId-error regionId-help" : "regionId-help"}
          aria-required="true"
          disabled={isLoading}
        />
        {touched.regionId && errors.regionId && (
          <p id="regionId-error" className="text-sm text-destructive" role="alert">
            {errors.regionId}
          </p>
        )}
        <p id="regionId-help" className="text-sm text-muted-foreground">
          Common regions: cn-hangzhou, cn-shanghai, cn-beijing, cn-shenzhen
        </p>
      </div>

      <div className="flex gap-2 justify-end pt-4">
        <Button 
          type="button" 
          variant="outline" 
          onClick={onCancel} 
          disabled={isLoading}
          aria-label="Cancel and return to account list"
        >
          Cancel
        </Button>
        <Button 
          type="submit" 
          disabled={isSubmitDisabled}
          aria-label={mode === "add" ? "Add account" : "Save account changes"}
          aria-disabled={isSubmitDisabled}
        >
          {isLoading && <Loader2 className="size-4 mr-2 animate-spin" aria-hidden="true" />}
          {mode === "add" ? "Add Account" : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}
