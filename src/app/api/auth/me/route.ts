import { NextResponse } from "next/server";
import { getAllUsers, getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const [currentUser, users] = await Promise.all([
      getCurrentUser(),
      getAllUsers(),
    ]);
    return NextResponse.json({ currentUser, users });
  } catch (error) {
    console.error("GET /api/auth/me error:", error);
    return NextResponse.json(
      { error: "Failed to load user session." },
      { status: 500 }
    );
  }
}