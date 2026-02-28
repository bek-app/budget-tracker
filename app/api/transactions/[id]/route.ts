import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// DELETE /api/transactions/[id]
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Рұқсат жоқ" }, { status: 401 });

  const { id } = await params;
  const { count } = await prisma.transaction.deleteMany({
    where: { id, userId: session.user.id },
  });
  if (count === 0) return NextResponse.json({ error: "Транзакция табылмады" }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}

// PUT /api/transactions/[id]
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Рұқсат жоқ" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();

  const existing = await prisma.transaction.findFirst({ where: { id, userId: session.user.id } });
  if (!existing) return NextResponse.json({ error: "Транзакция табылмады" }, { status: 404 });

  const transaction = await prisma.transaction.update({
    where: { id },
    data: {
      ...(body.title ? { title: body.title.trim() } : {}),
      ...(body.amount ? { amount: Number(body.amount) } : {}),
      ...(body.categoryId ? { categoryId: body.categoryId } : {}),
      ...(body.date ? { date: body.date } : {}),
      ...(body.note !== undefined ? { note: body.note?.trim() || null } : {}),
    },
    include: { category: true },
  });
  return NextResponse.json(transaction);
}
