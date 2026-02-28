import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/categories?type=income|expense
export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type");
  const categories = await prisma.category.findMany({
    where: type ? { type } : undefined,
    orderBy: { name: "asc" },
  });
  return NextResponse.json(categories);
}

// POST /api/categories  body: { name, type }
export async function POST(req: NextRequest) {
  const { name, type } = await req.json();
  if (!name?.trim() || !["income", "expense"].includes(type)) {
    return NextResponse.json({ error: "Жарамсыз деректер" }, { status: 400 });
  }
  try {
    const category = await prisma.category.create({
      data: { name: name.trim(), type },
    });
    return NextResponse.json(category, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Категория бұрыннан бар" }, { status: 409 });
  }
}
