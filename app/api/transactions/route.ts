import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// GET /api/transactions?type=income|expense&from=YYYY-MM-DD&to=YYYY-MM-DD
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Рұқсат жоқ" }, { status: 401 });

  const { searchParams } = req.nextUrl;
  const type = searchParams.get("type");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const transactions = await prisma.transaction.findMany({
    where: {
      userId: session.user.id,
      ...(type ? { type } : {}),
      ...(from ? { date: { gte: from } } : {}),
      ...(to ? { date: { lte: to } } : {}),
    },
    include: { category: true },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });
  return NextResponse.json(transactions);
}

// POST /api/transactions  body: { title, amount, type, categoryId, date, note? }
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Рұқсат жоқ" }, { status: 401 });

  const { title, amount, type, categoryId, date, note } = await req.json();

  if (!title?.trim() || !amount || Number(amount) <= 0 || !["income", "expense"].includes(type) || !categoryId || !date) {
    return NextResponse.json({ error: "Жарамсыз деректер" }, { status: 400 });
  }

  const category = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!category) return NextResponse.json({ error: "Категория табылмады" }, { status: 404 });

  const transaction = await prisma.transaction.create({
    data: { title: title.trim(), amount: Number(amount), type, categoryId, date, note: note?.trim() || null, userId: session.user.id },
    include: { category: true },
  });
  return NextResponse.json(transaction, { status: 201 });
}
