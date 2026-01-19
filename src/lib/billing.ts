import Client, {
  DescribeInstanceBillRequest,
  QueryCashCouponsRequest,
  QueryResourcePackageInstancesRequest,
} from "@alicloud/bssopenapi20171214";
import * as $OpenApi from "@alicloud/openapi-client";

export type BillingCredentials = {
  accessKeyId: string;
  accessKeySecret: string;
  regionId?: string;
};

export type BillingErrorPayload = {
  message: string;
  code?: string;
  requestId?: string;
  isAuthError?: boolean;
};

const DEFAULT_REGION = "cn-hangzhou";

export const getCurrentBillingCycle = (date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

export const createBillingClient = (credentials: BillingCredentials): Client => {
  const accessKeyId = credentials.accessKeyId?.trim();
  const accessKeySecret = credentials.accessKeySecret?.trim();

  if (!accessKeyId || !accessKeySecret) {
    throw new Error("Missing accessKeyId or accessKeySecret.");
  }

  const config = new $OpenApi.Config({
    accessKeyId,
    accessKeySecret,
    regionId: credentials.regionId?.trim() || DEFAULT_REGION,
  });

  return new Client(config);
};

export const buildCashCouponsRequest = (): QueryCashCouponsRequest => {
  return new QueryCashCouponsRequest({
    effectiveOrNot: true,
  });
};

export const buildResourcePackageRequest = (): QueryResourcePackageInstancesRequest => {
  return new QueryResourcePackageInstancesRequest({
    pageNum: 1,
    pageSize: 300,
  });
};

export const buildInstanceBillRequest = (
  billingCycle: string
): DescribeInstanceBillRequest => {
  return new DescribeInstanceBillRequest({
    billingCycle,
    granularity: "MONTHLY",
    maxResults: 100,
  });
};

export const extractBillingError = (error: unknown): BillingErrorPayload => {
  if (!error || typeof error !== "object") {
    return { message: "Unknown error" };
  }

  const candidate = error as {
    message?: string;
    description?: string;
    code?: string;
    requestId?: string;
  };

  const code = candidate.code || "";
  const isAuthError = 
    code.includes("InvalidAccessKeyId") ||
    code.includes("InvalidAccessKey") ||
    code.includes("Forbidden") ||
    code.includes("SignatureDoesNotMatch") ||
    code.includes("IncompleteSignature");

  return {
    message:
      candidate.description || candidate.message || "Alibaba Cloud API error",
    code: candidate.code,
    requestId: candidate.requestId,
    isAuthError,
  };
};
