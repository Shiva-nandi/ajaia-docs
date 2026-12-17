import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDb } from "@/lib/db";
import { SESSION_COOKIE } from "@/lib/auth";

const SwitchSchema = z.object({
  userId: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = SwitchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid userId." }, { status: 400 });
    }

    const db = await ensureDb();
    const res = await db.execute({
      sql: "SELECT id, name, email, avatar_color FROM users WHERE id = ?",
      args: [parsed.data.userId],
    });

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const user = res.rows[0];
    const response = NextResponse.json({ currentUser: user });
    response.cookies.set(SESSION_COOKIE, String(user.id), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });
    return response;
  } catch (error) {
    console.error("POST /api/auth/switch error:", error);
    return NextResponse.json(
      { error: "Failed to switch user." },
      { status: 500 }
    );
  }
}