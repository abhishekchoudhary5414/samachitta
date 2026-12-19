import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Stripe webhook has been deprecated in favor of Razorpay." },
    { status: 410 }
  );
}
