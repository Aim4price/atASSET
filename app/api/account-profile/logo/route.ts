import { NextRequest, NextResponse } from "next/server";
import { MAX_LOGO_UPLOAD_BYTES } from "../../../../lib/account-constants";
import { sanitizeLogoUrl, saveAccountLogo } from "../../../../lib/account-profile";
import { getServerSession } from "../../../../lib/auth-session";
import { businessBody } from "../../../../lib/business-network-api";
import { isTrustedRequestOrigin } from "../../../../lib/trusted-request-origin";

export const runtime = "nodejs";

export async function PUT(request: NextRequest) {
  if (!isTrustedRequestOrigin(request.headers.get("origin"), new URL(request.url).origin)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getServerSession({ allowOwnerApp: true });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "You must be signed in." }, { status: 401 });
  }
  const body = await businessBody(request, 3_000_000).catch(() => null);
  const logoUrl = sanitizeLogoUrl(body?.logoUrl);
  const imageData = logoUrl.slice(logoUrl.indexOf(",") + 1);
  if (!logoUrl.startsWith("data:image/") || Buffer.byteLength(imageData, "base64") > MAX_LOGO_UPLOAD_BYTES) {
    return NextResponse.json({ error: "Upload a JPG, PNG or WEBP logo of 2 MB or smaller." }, { status: 400 });
  }

  try {
    await saveAccountLogo(session.user.id, logoUrl);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Account logo update failed", error);
    return NextResponse.json({ error: "Failed to save account logo." }, { status: 500 });
  }
}
