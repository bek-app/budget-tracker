import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { sendVerificationCode } from "@/lib/email";

function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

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

    // 6-таңбалы код, 10 минут жарамды
    const code = generateCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.verificationCode.create({
      data: { userId: user.id, code, expiresAt },
    });

    await sendVerificationCode(user.email, user.name, code);

    return NextResponse.json({ email: user.email }, { status: 201 });
  } catch (err) {
    console.error("[register]", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
