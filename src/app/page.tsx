"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useCredentials } from "@/lib/credential-context";
import { CredentialManagerUI } from "@/components/credential-manager-ui";

const STORAGE_KEYS = {
  accessKeyId: "aliyun:accessKeyId",
  accessKeySecret: "aliyun:accessKeySecret",
  regionId: "aliyun:regionId",
  billingCycle: "aliyun:billingCycle",
} as const;

const DEFAULT_REGION_ID = "cn-hangzhou";

const getDefaultBillingCycle = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

const getBillingCycleParts = (cycle: string) => {
  const match = /^(\d{4})-(\d{2})$/.exec(cycle);
  if (!match) {
    return null;
  }
  return { year: match[1], month: match[2] };
};

const pad2 = (value: number) => String(value).padStart(2, "0");

const formatBillingDate = (date: Date) => {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(
    date.getDate()
  )}`;
};

const isDateInBillingCycle = (date: Date, cycle: string) => {
  const parts = getBillingCycleParts(cycle);
  if (!parts) {
    return false;
  }
  return (
    date.getFullYear() === Number(parts.year) &&
    date.getMonth() + 1 === Number(parts.month)
  );
};

const formatDateTime = (value?: string | number | Date | null) => {
  if (!value) {
    return "-";
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    const dateTimeMatch =
      /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})$/.exec(trimmed);
    if (dateTimeMatch) {
      return `${dateTimeMatch[1]} ${dateTimeMatch[2]}`;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return `${trimmed} 00:00:00`;
    }
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(
    date.getDate()
  )} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(
    date.getSeconds()
  )}`;
};

const currencyFormatter = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatCurrency = (value?: number | string | null) => {
  if (value === null || value === undefined || value === "") {
    return "-";
  }
  const numericValue = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numericValue)) {
    return "-";
  }
  return currencyFormatter.format(numericValue);
};

/**
 * Mask a secret key by showing only the first 4 and last 4 characters
 * with asterisks in the middle
 */
const maskSecret = (secret: string): string => {
  if (secret.length <= 8) {
    return "****";
  }
  const first4 = secret.slice(0, 4);
  const last4 = secret.slice(-4);
  return `${first4}****${last4}`;
};

type ApiResponse<T> = {
  data?: T;
  requestId?: string;
  message?: string;
  code?: string;
  error?: string;
};

type CashCoupon = {
  cashCouponId?: number;
  cashCouponNo?: string;
  balance?: string;
  nominalValue?: string;
  status?: string;
  expiryTime?: string;
  applicableProducts?: string;
  description?: string;
  Description?: string;
};

type CashCouponData = {
  cashCoupon?: CashCoupon[];
};

type ResourcePackageInstance = {
  instanceId?: string;
  commodityCode?: string;
  packageType?: string;
  totalAmount?: string;
  totalAmountUnit?: string;
  remainingAmount?: string;
  remainingAmountUnit?: string;
  expiryTime?: string;
  status?: string;
  region?: string;
};

type ResourcePackageData = {
  instances?: {
    instance?: ResourcePackageInstance[];
  };
  pageNum?: string;
  pageSize?: string;
  totalCount?: string;
};

type InstanceBillItem = {
  productName?: string;
  productDetail?: string;
  instanceID?: string;
  pretaxGrossAmount?: number;
  afterDiscountAmount?: number;
  deductedByCoupons?: number;
  servicePeriod?: string | number;
  servicePeriodUnit?: string;
  billingDate?: string;
};

const getInstanceKey = (item: InstanceBillItem) => {
  const instanceId = item.instanceID?.trim();
  if (instanceId) {
    return instanceId;
  }
  const productName = item.productName?.trim() ?? "";
  const productDetail = item.productDetail?.trim() ?? "";
  return `${productName}::${productDetail}`;
};

const getAfterDiscountAmount = (item: InstanceBillItem) => {
  const amount = item.afterDiscountAmount;
  if (amount === null || amount === undefined || amount === "") {
    return null;
  }
  const numericAmount = typeof amount === "number" ? amount : Number(amount);
  if (!Number.isFinite(numericAmount)) {
    return null;
  }
  return numericAmount;
};

const buildInstanceAmountMap = (items: InstanceBillItem[]) => {
  const amounts = new Map<string, number>();
  items.forEach((item) => {
    const amount = getAfterDiscountAmount(item);
    if (amount === null) {
      return;
    }
    const key = getInstanceKey(item);
    const current = amounts.get(key) ?? 0;
    amounts.set(key, current + amount);
  });
  return amounts;
};

const sumAmountMap = (amounts: Map<string, number>) => {
  let total = 0;
  amounts.forEach((value) => {
    if (Number.isFinite(value)) {
      total += value;
    }
  });
  return total;
};

type InstanceBillData = {
  items?: InstanceBillItem[];
};

const requestJson = async <T,>(
  url: string,
  payload: Record<string, unknown>
): Promise<T> => {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = (await response.json()) as T & { error?: string };

  if (!response.ok) {
    // Check for authentication errors
    if (response.status === 401 || response.status === 403) {
      const error = new Error(data.error || "认证失败");
      (error as Error & { isAuthError: boolean }).isAuthError = true;
      throw error;
    }
    throw new Error("请求失败，请稍后重试。");
  }

  return data;
};

export default function Home() {
  const defaultBillingCycle = getDefaultBillingCycle();
  const defaultCycleParts = getBillingCycleParts(defaultBillingCycle);
  
  // Get credentials from context
  const { activeCredential } = useCredentials();
  
  const [accessKeyId, setAccessKeyId] = useState("");
  const [accessKeySecret, setAccessKeySecret] = useState("");
  const [regionId, setRegionId] = useState(DEFAULT_REGION_ID);
  const [billingCycle, setBillingCycle] = useState(defaultBillingCycle);
  const [billingYearInput, setBillingYearInput] = useState(
    defaultCycleParts?.year ?? ""
  );
  const [billingMonthInput, setBillingMonthInput] = useState(
    defaultCycleParts?.month ?? ""
  );
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [credentialsSaved, setCredentialsSaved] = useState(false);
  const [activeTab, setActiveTab] = useState("bills");
  const [afterDiscountSort, setAfterDiscountSort] = useState<"desc" | "asc">(
    "desc"
  );
  const [manageAccountsOpen, setManageAccountsOpen] = useState(false);

  const [cashCoupons, setCashCoupons] = useState<CashCoupon[]>([]);
  const [resourcePackages, setResourcePackages] = useState<
    ResourcePackageInstance[]
  >([]);
  const [instanceBills, setInstanceBills] = useState<InstanceBillItem[]>([]);
  const [todayInstanceBills, setTodayInstanceBills] = useState<
    InstanceBillItem[]
  >([]);
  const [yesterdayInstanceBills, setYesterdayInstanceBills] = useState<
    InstanceBillItem[]
  >([]);
  const [dailyBillDates, setDailyBillDates] = useState<{
    today: string | null;
    yesterday: string | null;
  }>({ today: null, yesterday: null });
  const loadCashCouponsRef = useRef<() => Promise<void>>(
    () => Promise.resolve()
  );
  const loadResourcePackagesRef = useRef<() => Promise<void>>(
    () => Promise.resolve()
  );
  const loadInstanceBillsRef = useRef<() => Promise<void>>(
    () => Promise.resolve()
  );

  const [loading, setLoading] = useState({
    coupons: false,
    packages: false,
    bills: false,
  });
  const [errors, setErrors] = useState({
    coupons: "",
    packages: "",
    bills: "",
  });
  const [authErrors, setAuthErrors] = useState({
    coupons: false,
    packages: false,
    bills: false,
  });

  useEffect(() => {
    const storedAccessKeyId = localStorage.getItem(STORAGE_KEYS.accessKeyId);
    const storedAccessKeySecret = localStorage.getItem(
      STORAGE_KEYS.accessKeySecret
    );
    const storedRegionId = localStorage.getItem(STORAGE_KEYS.regionId);
    const storedBillingCycle = localStorage.getItem(STORAGE_KEYS.billingCycle);

    if (storedAccessKeyId) {
      setAccessKeyId(storedAccessKeyId);
    }

    if (storedAccessKeySecret) {
      setAccessKeySecret(storedAccessKeySecret);
    }

    if (storedRegionId) {
      setRegionId(storedRegionId);
    }

    if (storedBillingCycle) {
      const parts = getBillingCycleParts(storedBillingCycle);
      if (parts) {
        setBillingCycle(storedBillingCycle);
        setBillingYearInput(parts.year);
        setBillingMonthInput(parts.month);
      }
    }

    if (storedAccessKeyId && storedAccessKeySecret) {
      setCredentialsSaved(true);
    }
  }, []);

  // Check if we have credentials from active credential or local state
  const hasCredentials = Boolean(
    activeCredential || (accessKeyId && accessKeySecret)
  );

  // Use active credential from context for API requests
  const basePayload = useMemo(
    () => {
      if (activeCredential) {
        return {
          accessKeyId: activeCredential.accessKeyId,
          accessKeySecret: activeCredential.accessKeySecret,
          regionId: activeCredential.regionId,
        };
      }
      // Fallback to local state for backward compatibility
      return {
        accessKeyId,
        accessKeySecret,
        regionId,
      };
    },
    [activeCredential, accessKeyId, accessKeySecret, regionId]
  );

  const handleSave = () => {
    localStorage.setItem(STORAGE_KEYS.accessKeyId, accessKeyId);
    localStorage.setItem(STORAGE_KEYS.accessKeySecret, accessKeySecret);
    localStorage.setItem(STORAGE_KEYS.regionId, regionId || DEFAULT_REGION_ID);
    localStorage.setItem(STORAGE_KEYS.billingCycle, billingCycle);
    setSavedAt(new Date().toISOString());
    setCredentialsSaved(true);
  };

  const handleClear = () => {
    localStorage.removeItem(STORAGE_KEYS.accessKeyId);
    localStorage.removeItem(STORAGE_KEYS.accessKeySecret);
    localStorage.removeItem(STORAGE_KEYS.regionId);
    localStorage.removeItem(STORAGE_KEYS.billingCycle);
    setAccessKeyId("");
    setAccessKeySecret("");
    setRegionId(DEFAULT_REGION_ID);
    const resetCycle = getDefaultBillingCycle();
    const resetParts = getBillingCycleParts(resetCycle);
    setBillingCycle(resetCycle);
    setBillingYearInput(resetParts?.year ?? "");
    setBillingMonthInput(resetParts?.month ?? "");
    setSavedAt(null);
    setCredentialsSaved(false);
  };

  const loadCashCoupons = async () => {
    // Check if active credential exists
    if (!activeCredential) {
      setErrors((prev) => ({
        ...prev,
        coupons: "请在查询前选择一个账户。",
      }));
      setAuthErrors((prev) => ({ ...prev, coupons: false }));
      return;
    }

    setLoading((prev) => ({ ...prev, coupons: true }));
    setErrors((prev) => ({ ...prev, coupons: "" }));
    setAuthErrors((prev) => ({ ...prev, coupons: false }));

    try {
      const data = await requestJson<ApiResponse<CashCouponData>>(
        "/api/billing/cash-coupons",
        basePayload
      );

      const items = (data.data?.cashCoupon ?? []).filter((coupon) => {
        const description = (coupon.description ?? coupon.Description ?? "").trim();
        return description !== "满减券";
      });
      setCashCoupons(items);
    } catch (error) {
      const isAuthError = (error as Error & { isAuthError?: boolean }).isAuthError;
      setAuthErrors((prev) => ({ ...prev, coupons: !!isAuthError }));
      setErrors((prev) => ({
        ...prev,
        coupons: isAuthError 
          ? `账户"${activeCredential.label}"的凭证无效。请检查并更新凭证。`
          : "请求失败，请稍后重试。",
      }));
    } finally {
      setLoading((prev) => ({ ...prev, coupons: false }));
    }
  };

  const loadResourcePackages = async () => {
    // Check if active credential exists
    if (!activeCredential) {
      setErrors((prev) => ({
        ...prev,
        packages: "请在查询前选择一个账户。",
      }));
      setAuthErrors((prev) => ({ ...prev, packages: false }));
      return;
    }

    setLoading((prev) => ({ ...prev, packages: true }));
    setErrors((prev) => ({ ...prev, packages: "" }));
    setAuthErrors((prev) => ({ ...prev, packages: false }));

    try {
      const data = await requestJson<ApiResponse<ResourcePackageData>>(
        "/api/billing/resource-packages",
        basePayload
      );

      const items = data.data?.instances?.instance ?? [];
      setResourcePackages(items);
    } catch (error) {
      const isAuthError = (error as Error & { isAuthError?: boolean }).isAuthError;
      setAuthErrors((prev) => ({ ...prev, packages: !!isAuthError }));
      setErrors((prev) => ({
        ...prev,
        packages: isAuthError 
          ? `账户"${activeCredential.label}"的凭证无效。请检查并更新凭证。`
          : "请求失败，请稍后重试。",
      }));
    } finally {
      setLoading((prev) => ({ ...prev, packages: false }));
    }
  };

  const loadInstanceBills = async () => {
    // Check if active credential exists
    if (!activeCredential) {
      setErrors((prev) => ({
        ...prev,
        bills: "请在查询前选择一个账户。",
      }));
      setAuthErrors((prev) => ({ ...prev, bills: false }));
      return;
    }

    setLoading((prev) => ({ ...prev, bills: true }));
    setErrors((prev) => ({ ...prev, bills: "" }));
    setAuthErrors((prev) => ({ ...prev, bills: false }));

    try {
      const now = new Date();
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);

      const todayBillingDate = isDateInBillingCycle(now, billingCycle)
        ? formatBillingDate(now)
        : null;
      const yesterdayBillingDate = isDateInBillingCycle(yesterday, billingCycle)
        ? formatBillingDate(yesterday)
        : null;

      const fetchInstanceBills = async ({
        granularity,
        billingDate,
      }: {
        granularity: "MONTHLY" | "DAILY";
        billingDate?: string | null;
      }) => {
        const data = await requestJson<ApiResponse<InstanceBillData>>(
          "/api/billing/instance-bill",
          {
            ...basePayload,
            billingCycle,
            granularity,
            billingDate: billingDate ?? undefined,
          }
        );

        return data.data?.items ?? [];
      };

      const [monthlyItems, todayItems, yesterdayItems] = await Promise.all([
        fetchInstanceBills({ granularity: "MONTHLY" }),
        todayBillingDate
          ? fetchInstanceBills({
              granularity: "DAILY",
              billingDate: todayBillingDate,
            })
          : Promise.resolve([]),
        yesterdayBillingDate
          ? fetchInstanceBills({
              granularity: "DAILY",
              billingDate: yesterdayBillingDate,
            })
          : Promise.resolve([]),
      ]);

      setInstanceBills(monthlyItems);
      setTodayInstanceBills(todayItems);
      setYesterdayInstanceBills(yesterdayItems);
      setDailyBillDates({
        today: todayBillingDate,
        yesterday: yesterdayBillingDate,
      });
    } catch (error) {
      const isAuthError = (error as Error & { isAuthError?: boolean }).isAuthError;
      setAuthErrors((prev) => ({ ...prev, bills: !!isAuthError }));
      setErrors((prev) => ({
        ...prev,
        bills: isAuthError 
          ? `账户"${activeCredential.label}"的凭证无效。请检查并更新凭证。`
          : "请求失败，请稍后重试。",
      }));
    } finally {
      setLoading((prev) => ({ ...prev, bills: false }));
    }
  };

  const sortedInstanceBills = useMemo(() => {
    return instanceBills
      .map((item, index) => ({ item, index }))
      .sort((a, b) => {
        const aValue = getAfterDiscountAmount(a.item);
        const bValue = getAfterDiscountAmount(b.item);

        if (aValue === null && bValue === null) {
          return a.index - b.index;
        }
        if (aValue === null) {
          return 1;
        }
        if (bValue === null) {
          return -1;
        }
        if (aValue === bValue) {
          return a.index - b.index;
        }
        return afterDiscountSort === "asc"
          ? aValue - bValue
          : bValue - aValue;
      })
      .map(({ item }) => item);
  }, [instanceBills, afterDiscountSort]);

  const todayBillAmounts = useMemo(
    () => buildInstanceAmountMap(todayInstanceBills),
    [todayInstanceBills]
  );
  const yesterdayBillAmounts = useMemo(
    () => buildInstanceAmountMap(yesterdayInstanceBills),
    [yesterdayInstanceBills]
  );

  const billTotals = useMemo(() => {
    const monthTotal = instanceBills.reduce((total, item) => {
      const amount = getAfterDiscountAmount(item);
      return total + (amount ?? 0);
    }, 0);
    const todayTotal = dailyBillDates.today
      ? sumAmountMap(todayBillAmounts)
      : null;
    const yesterdayTotal = dailyBillDates.yesterday
      ? sumAmountMap(yesterdayBillAmounts)
      : null;

    return {
      month: monthTotal,
      today: todayTotal,
      yesterday: yesterdayTotal,
    };
  }, [
    instanceBills,
    todayBillAmounts,
    yesterdayBillAmounts,
    dailyBillDates,
  ]);

  const handleBillingYearChange = (value: string) => {
    const normalized = value.replace(/\D/g, "").slice(0, 4);
    setBillingYearInput(normalized);
    if (normalized.length === 4 && billingMonthInput.length === 2) {
      const monthNumber = Number(billingMonthInput);
      if (monthNumber >= 1 && monthNumber <= 12) {
        setBillingCycle(`${normalized}-${billingMonthInput}`);
      }
    }
  };

  const handleBillingMonthChange = (value: string) => {
    const normalized = value.replace(/\D/g, "").slice(0, 2);
    setBillingMonthInput(normalized);
    if (normalized.length === 2 && billingYearInput.length === 4) {
      const monthNumber = Number(normalized);
      if (monthNumber >= 1 && monthNumber <= 12) {
        setBillingCycle(`${billingYearInput}-${normalized}`);
      }
    }
  };

  const handleBillingMonthBlur = () => {
    if (billingMonthInput.length === 1) {
      const monthNumber = Number(billingMonthInput);
      if (monthNumber >= 1 && monthNumber <= 9) {
        const padded = `0${monthNumber}`;
        setBillingMonthInput(padded);
        if (billingYearInput.length === 4) {
          setBillingCycle(`${billingYearInput}-${padded}`);
        }
      }
    }
  };

  const handleSetCurrentBillingCycle = () => {
    const current = getDefaultBillingCycle();
    const parts = getBillingCycleParts(current);
    setBillingCycle(current);
    setBillingYearInput(parts?.year ?? "");
    setBillingMonthInput(parts?.month ?? "");
  };

  loadCashCouponsRef.current = loadCashCoupons;
  loadResourcePackagesRef.current = loadResourcePackages;
  loadInstanceBillsRef.current = loadInstanceBills;

  useEffect(() => {
    if (!activeCredential) {
      return;
    }

    if (activeTab === "bills") {
      loadInstanceBillsRef.current();
    }

    if (activeTab === "coupons") {
      loadCashCouponsRef.current();
    }

    if (activeTab === "packages") {
      loadResourcePackagesRef.current();
    }
  }, [activeTab, activeCredential]);

  return (
    <div className="min-h-screen bg-muted/40">
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-10">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            阿里云账单查询
          </h1>
          <p className="text-sm text-muted-foreground">
            将访问密钥保存到本地存储，然后通过官方开发工具包查询现金券、资源包与实例账单。
          </p>
        </header>

        {/* Active Credential Display */}
        {activeCredential ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background px-4 py-3">
            <div className="space-y-2 flex-1">
              <p className="text-sm font-medium">当前账户</p>
              <div className="space-y-1">
                <p className="font-semibold">{activeCredential.label}</p>
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <div className="flex gap-2">
                    <span className="min-w-[80px]">Access Key:</span>
                    <span className="font-mono">{activeCredential.accessKeyId}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="min-w-[80px]">Secret Key:</span>
                    <span className="font-mono">{maskSecret(activeCredential.accessKeySecret)}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="min-w-[80px]">Region:</span>
                    <span className="font-mono">{activeCredential.regionId}</span>
                  </div>
                </div>
              </div>
            </div>
            <Dialog open={manageAccountsOpen} onOpenChange={setManageAccountsOpen}>
              <DialogTrigger asChild>
                <Button 
                  variant="secondary"
                  aria-label="管理账户 - 打开账户管理对话框"
                >
                  管理账户
                </Button>
              </DialogTrigger>
              <DialogContent 
                className="max-w-2xl max-h-[80vh] overflow-y-auto"
                aria-describedby="manage-accounts-description"
              >
                <DialogHeader>
                  <DialogTitle>管理账户</DialogTitle>
                  <DialogDescription id="manage-accounts-description">
                    添加、编辑或删除阿里云账户凭证。
                  </DialogDescription>
                </DialogHeader>
                <CredentialManagerUI />
              </DialogContent>
            </Dialog>
          </div>
        ) : credentialsSaved ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background px-4 py-3">
            <div className="space-y-1">
              <p className="text-sm font-medium">已读取本地凭证</p>
              {savedAt ? (
                <p className="text-xs text-muted-foreground">
                  保存时间：{formatDateTime(savedAt)}
                </p>
              ) : null}
            </div>
            <Button variant="secondary" onClick={handleClear}>
              清除凭证
            </Button>
          </div>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>凭证</CardTitle>
              <CardDescription>
                访问密钥只会保存在本地，并仅用于本地接口请求。
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="access-key-id">访问密钥标识</Label>
                <Input
                  id="access-key-id"
                  value={accessKeyId}
                  onChange={(event) => setAccessKeyId(event.target.value)}
                  placeholder="请输入访问密钥标识"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="access-key-secret">访问密钥密钥</Label>
                <Input
                  id="access-key-secret"
                  type="password"
                  value={accessKeySecret}
                  onChange={(event) => setAccessKeySecret(event.target.value)}
                  placeholder="请输入访问密钥密钥"
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-wrap gap-3">
              <Button onClick={handleSave} disabled={!hasCredentials}>
                保存到本地
              </Button>
              <Button variant="secondary" onClick={handleClear}>
                清除本地数据
              </Button>
              {savedAt ? (
                <span className="text-xs text-muted-foreground">
                  保存时间：{formatDateTime(savedAt)}
                </span>
              ) : null}
            </CardFooter>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>查询设置</CardTitle>
            <CardDescription>用于所有查询的基础参数设置。</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="region-id-setting">地域标识</Label>
              <Input
                id="region-id-setting"
                value={regionId}
                onChange={(event) => setRegionId(event.target.value)}
                placeholder="请输入地域标识"
              />
            </div>
          </CardContent>
        </Card>

        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="bills">实例账单</TabsTrigger>
            <TabsTrigger value="coupons">现金券</TabsTrigger>
            <TabsTrigger value="packages">资源包</TabsTrigger>
          </TabsList>

          <TabsContent value="bills">
            <Card>
              <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <CardTitle>实例账单查询</CardTitle>
                  <CardDescription>
                    查询所选账期的实例账单明细。
                  </CardDescription>
                </div>
                <Button
                  onClick={loadInstanceBills}
                  disabled={!activeCredential || loading.bills}
                >
                  {loading.bills ? "加载中..." : "刷新"}
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2 rounded-lg border bg-background p-4">
                  <Label className="text-sm font-medium">账期</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      value={billingYearInput}
                      onChange={(event) =>
                        handleBillingYearChange(event.target.value)
                      }
                      className="w-24"
                      inputMode="numeric"
                      placeholder="2025"
                    />
                    <span className="text-sm text-muted-foreground">年</span>
                    <Input
                      value={billingMonthInput}
                      onChange={(event) =>
                        handleBillingMonthChange(event.target.value)
                      }
                      onBlur={handleBillingMonthBlur}
                      className="w-20"
                      inputMode="numeric"
                      placeholder="08"
                    />
                    <span className="text-sm text-muted-foreground">月</span>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleSetCurrentBillingCycle}
                    >
                      本月
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      当前账期：{billingCycle}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    请输入四位年份与两位月份，月份范围为 01 至 12。
                  </p>
                </div>
                {errors.bills ? (
                  <div className="space-y-2">
                    <div className="text-sm text-destructive">
                      {errors.bills}
                    </div>
                    {authErrors.bills && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setManageAccountsOpen(true)}
                      >
                        管理凭证
                      </Button>
                    )}
                  </div>
                ) : null}
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>产品</TableHead>
                      <TableHead>实例标识</TableHead>
                      <TableHead>今日消费</TableHead>
                      <TableHead>昨日消费</TableHead>
                      <TableHead>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="-ml-3 h-8 px-2"
                          onClick={() =>
                            setAfterDiscountSort((prev) =>
                              prev === "desc" ? "asc" : "desc"
                            )
                          }
                          title={`按本月消费${afterDiscountSort === "desc" ? "降序" : "升序"}排序`}
                        >
                          本月消费
                          <span className="text-xs text-muted-foreground">
                            {afterDiscountSort === "desc" ? "降序" : "升序"}
                          </span>
                        </Button>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedInstanceBills.length ? (
                      sortedInstanceBills.map((item, index) => {
                        const instanceKey = getInstanceKey(item);
                        const todayAmount = dailyBillDates.today
                          ? todayBillAmounts.get(instanceKey) ?? 0
                          : null;
                        const yesterdayAmount = dailyBillDates.yesterday
                          ? yesterdayBillAmounts.get(instanceKey) ?? 0
                          : null;

                        return (
                          <TableRow
                            key={`bill-${index}`}
                          >
                            <TableCell>
                              <div className="space-y-1">
                                <div>{item.productName ?? "-"}</div>
                                <div className="text-xs text-muted-foreground">
                                  {item.productDetail ?? "-"}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="max-w-[200px] truncate font-mono text-xs" title={item.instanceID ?? "-"}>
                                {item.instanceID ?? "-"}
                              </div>
                            </TableCell>
                            <TableCell className="font-mono tabular-nums">
                              {formatCurrency(todayAmount)}
                            </TableCell>
                            <TableCell className="font-mono tabular-nums">
                              {formatCurrency(yesterdayAmount)}
                            </TableCell>
                            <TableCell className="font-mono tabular-nums">
                              {formatCurrency(item.afterDiscountAmount)}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={5} className="text-muted-foreground">
                          暂无数据
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                  {instanceBills.length ? (
                    <TableFooter>
                      <TableRow>
                        <TableCell colSpan={2}>合计</TableCell>
                        <TableCell className="font-mono tabular-nums">
                          {formatCurrency(billTotals.today)}
                        </TableCell>
                        <TableCell className="font-mono tabular-nums">
                          {formatCurrency(billTotals.yesterday)}
                        </TableCell>
                        <TableCell className="font-mono tabular-nums">
                          {formatCurrency(billTotals.month)}
                        </TableCell>
                      </TableRow>
                    </TableFooter>
                  ) : null}
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="coupons">
            <Card>
              <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <CardTitle>现金券查询</CardTitle>
                  <CardDescription>
                    获取可用的现金券信息。
                  </CardDescription>
                </div>
                <Button
                  onClick={loadCashCoupons}
                  disabled={!activeCredential || loading.coupons}
                >
                  {loading.coupons ? "加载中..." : "刷新"}
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {errors.coupons ? (
                  <div className="space-y-2">
                    <div className="text-sm text-destructive">
                      {errors.coupons}
                    </div>
                    {authErrors.coupons && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setManageAccountsOpen(true)}
                      >
                        管理凭证
                      </Button>
                    )}
                  </div>
                ) : null}
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>编号</TableHead>
                      <TableHead>余额</TableHead>
                      <TableHead>面额</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead>到期时间</TableHead>
                      <TableHead>适用产品</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cashCoupons.length ? (
                      cashCoupons.map((coupon, index) => (
                        <TableRow
                          key={`${coupon.cashCouponId ?? coupon.cashCouponNo ?? "coupon"}-${index}`}
                        >
                          <TableCell>
                            {coupon.cashCouponId ?? coupon.cashCouponNo ?? "-"}
                          </TableCell>
                          <TableCell className="font-mono tabular-nums">
                            {formatCurrency(coupon.balance)}
                          </TableCell>
                          <TableCell className="font-mono tabular-nums">
                            {formatCurrency(coupon.nominalValue)}
                          </TableCell>
                          <TableCell>{coupon.status ?? "-"}</TableCell>
                          <TableCell>{formatDateTime(coupon.expiryTime)}</TableCell>
                          <TableCell>
                            {coupon.applicableProducts ?? "-"}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-muted-foreground">
                          暂无数据
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="packages">
            <Card>
              <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <CardTitle>资源包查询</CardTitle>
                  <CardDescription>
                    查看资源包使用量与剩余额度。
                  </CardDescription>
                </div>
                <Button
                  onClick={loadResourcePackages}
                  disabled={!activeCredential || loading.packages}
                >
                  {loading.packages ? "加载中..." : "刷新"}
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {errors.packages ? (
                  <div className="space-y-2">
                    <div className="text-sm text-destructive">
                      {errors.packages}
                    </div>
                    {authErrors.packages && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setManageAccountsOpen(true)}
                      >
                        管理凭证
                      </Button>
                    )}
                  </div>
                ) : null}
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>实例标识</TableHead>
                      <TableHead>商品编码</TableHead>
                      <TableHead>总量</TableHead>
                      <TableHead>剩余</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead>到期时间</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {resourcePackages.length ? (
                      resourcePackages.map((instance, index) => (
                        <TableRow
                          key={`${instance.instanceId ?? "instance"}-${index}`}
                        >
                          <TableCell>
                            <div className="max-w-[200px] truncate font-mono text-xs" title={instance.instanceId ?? "-"}>
                              {instance.instanceId ?? "-"}
                            </div>
                          </TableCell>
                          <TableCell>{instance.commodityCode ?? "-"}</TableCell>
                          <TableCell>
                            {instance.totalAmount ?? "-"} {" "}
                            {instance.totalAmountUnit ?? ""}
                          </TableCell>
                          <TableCell>
                            {instance.remainingAmount ?? "-"} {" "}
                            {instance.remainingAmountUnit ?? ""}
                          </TableCell>
                          <TableCell>{instance.status ?? "-"}</TableCell>
                          <TableCell>
                            {formatDateTime(instance.expiryTime)}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-muted-foreground">
                          暂无数据
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
