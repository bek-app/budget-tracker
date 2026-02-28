import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// PUT /api/categories/[id]  body: { name }
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { name } = await req.json();
  if (!name?.trim()) {
    return NextResponse.json({ error: "Атауы міндетті" }, { status: 400 });
  }
  try {
    const category = await prisma.category.update({
      where: { id },
      data: { name: name.trim() },
    });
    return NextResponse.json(category);
  } catch {
    return NextResponse.json({ error: "Категория табылмады" }, { status: 404 });
  }
}

// DELETE /api/categories/[id]
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const txCount = await prisma.transaction.count({ where: { categoryId: id } });
  if (txCount > 0) {
    return NextResponse.json(
      { error: `Бұл категорияда ${txCount} транзакция бар. Алдымен оларды жойыңыз.` },
      { status: 409 }
    );
  }
  await prisma.category.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
}
