import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createSessionValue, sessionCookie } from "@/lib/auth";
import { env } from "@/lib/env";

export async function POST(request: Request) {
  const { password } = await request.json() as { password?: string };
  const supplied = Buffer.from(password ?? "");
  const expected = Buffer.from(env.websitePassword());
  const valid = supplied.length === expected.length && timingSafeEqual(supplied, expected);
  if (!valid) return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(sessionCookie.name, createSessionValue(), sessionCookie.options);
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(sessionCookie.name);
  return response;
}
