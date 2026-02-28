import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const { email, name, password } = await req.json();

    if (!email?.trim() || !name?.trim() || !password || password.length < 6) {
      return NextResponse.json({ error: "Барлық өрістерді толтырыңыз (пароль ≥ 6 таңба)" }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "Бұл email тіркелген" }, { status: 409 });
    }

    const hashed = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { email: email.trim(), name: name.trim(), password: hashed },
    });

    return NextResponse.json({ id: user.id, email: user.email, name: user.name }, { status: 201 });
  } catch (err) {
    console.error("[register]", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
