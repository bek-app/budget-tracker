import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// DELETE /api/transactions/[id]
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    await prisma.transaction.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json({ error: "Транзакция табылмады" }, { status: 404 });
  }
}

// PUT /api/transactions/[id]  body: { title?, amount?, categoryId?, date?, note? }
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  try {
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
  } catch {
    return NextResponse.json({ error: "Транзакция табылмады" }, { status: 404 });
  }
}
