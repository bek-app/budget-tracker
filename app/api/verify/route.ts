import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// POST /api/verify  body: { email, code }
export async function POST(req: NextRequest) {
  try {
    const { email, code } = await req.json();
    if (!email || !code) {
      return NextResponse.json({ error: "Email және код міндетті" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: "Қолданушы табылмады" }, { status: 404 });
    }

    if (user.emailVerified) {
      return NextResponse.json({ ok: true, message: "Email бұрыннан расталған" });
    }

    const record = await prisma.verificationCode.findFirst({
      where: { userId: user.id, code },
      orderBy: { createdAt: "desc" },
    });

    if (!record) {
      return NextResponse.json({ error: "Код қате" }, { status: 400 });
    }

    if (new Date() > record.expiresAt) {
      return NextResponse.json({ error: "Код мерзімі өтіп кеткен. Қайта тіркелу қажет." }, { status: 400 });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true },
    });

    // Clean up all codes for this user
    await prisma.verificationCode.deleteMany({ where: { userId: user.id } });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[verify]", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

// POST /api/verify/resend  — handled via ?resend=1
export async function GET(req: NextRequest) {
  // Resend code
  const email = req.nextUrl.searchParams.get("email");
  if (!email) return NextResponse.json({ error: "Email міндетті" }, { status: 400 });

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.emailVerified) {
      return NextResponse.json({ error: "Жарамсыз сұраныс" }, { status: 400 });
    }

    const { sendVerificationCode } = await import("@/lib/email");
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    // Delete old codes
    await prisma.verificationCode.deleteMany({ where: { userId: user.id } });

    await prisma.verificationCode.create({
      data: { userId: user.id, code, expiresAt },
    });

    await sendVerificationCode(user.email, user.name, code);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[verify/resend]", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
