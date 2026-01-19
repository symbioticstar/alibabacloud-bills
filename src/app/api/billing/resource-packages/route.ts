import { NextResponse } from "next/server";
import {
  buildResourcePackageRequest,
  createBillingClient,
  extractBillingError,
} from "@/lib/billing";

type ResourcePackagesRequestBody = {
  accessKeyId?: string;
  accessKeySecret?: string;
  regionId?: string;
};

export async function POST(request: Request) {
  let body: ResourcePackagesRequestBody;

  try {
    body = (await request.json()) as ResourcePackagesRequestBody;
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

    const response = await client.queryResourcePackageInstances(
      buildResourcePackageRequest()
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
