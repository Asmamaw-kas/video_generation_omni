import { NextResponse } from "next/server";
import { ADMIN_SECRET } from "@/lib/config";
import { reviewPayment } from "@/lib/payments";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: { secret?: string; paymentId?: number; action?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 });
  }

  if (body.secret !== ADMIN_SECRET) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  const paymentId = Number(body.paymentId);
  const action = body.action === "approve" ? "approve" : body.action === "reject" ? "reject" : null;
  if (!paymentId || !action) {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 });
  }

  const result = await reviewPayment(paymentId, action, "admin-panel");
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 404 });
  }
  return NextResponse.json({
    ok: true,
    already: result.already,
    payment: { id: result.payment.id, status: result.payment.status },
  });
}
