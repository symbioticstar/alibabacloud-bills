import { NextResponse } from "next/server";
import {
  buildInstanceBillRequest,
  createBillingClient,
  extractBillingError,
  getCurrentBillingCycle,
} from "@/lib/billing";

type InstanceBillRequestBody = {
  accessKeyId?: string;
  accessKeySecret?: string;
  regionId?: string;
  billingCycle?: string;
  granularity?: "MONTHLY" | "DAILY";
  billingDate?: string;
};

export async function POST(request: Request) {
  let body: InstanceBillRequestBody;

  try {
    body = (await request.json()) as InstanceBillRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  if (!body.accessKeyId || !body.accessKeySecret) {
    return NextResponse.json(
      { error: "Missing accessKeyId or accessKeySecret." },
      { status: 400 }
    );
  }

  try {
    const client = createBillingClient({
      accessKeyId: body.accessKeyId,
      accessKeySecret: body.accessKeySecret,
      regionId: body.regionId,
    });

    const billingCycle = body.billingCycle?.trim() || getCurrentBillingCycle();

    const granularity =
      body.granularity === "DAILY" || body.granularity === "MONTHLY"
        ? body.granularity
        : undefined;
    const billingDate = body.billingDate?.trim() || undefined;

    const response = await client.describeInstanceBill(
      buildInstanceBillRequest({
        billingCycle,
        granularity,
        billingDate,
      })
    );

    return NextResponse.json({
      data: response.body?.data ?? null,
      requestId: response.body?.requestId,
      message: response.body?.message,
      code: response.body?.code,
    });
  } catch (error) {
    const payload = extractBillingError(error);
    const status = payload.isAuthError ? 401 : 400;
    return NextResponse.json({ error: payload.message, ...payload }, { status });
  }
}
