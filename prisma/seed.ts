import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const adapter = new PrismaBetterSqlite3({ url: `file:${path.resolve("dev.db")}` });
const prisma = new PrismaClient({ adapter });

const INCOME_CATEGORIES = [
  "Жалақы",
  "Фриланс",
  "Бизнес",
  "Инвестиция",
  "Сыйлық",
  "Зейнетақы",
  "Басқа",
];

const EXPENSE_CATEGORIES = [
  "Тамақ",
  "Көлік",
  "Тұрғын үй",
  "Денсаулық",
  "Оқу",
  "Киім",
  "Ойын-сауық",
  "Коммуналдық",
  "Байланыс",
  "Басқа",
];

async function main() {
  for (const name of INCOME_CATEGORIES) {
    await prisma.category.upsert({
      where: { name_type: { name, type: "income" } },
      update: {},
      create: { name, type: "income" },
    });
  }

  for (const name of EXPENSE_CATEGORIES) {
    await prisma.category.upsert({
      where: { name_type: { name, type: "expense" } },
      update: {},
      create: { name, type: "expense" },
    });
  }

  const jalaky = await prisma.category.findFirst({ where: { name: "Жалақы", type: "income" } });
  const tamaq = await prisma.category.findFirst({ where: { name: "Тамақ", type: "expense" } });
  const turgyn = await prisma.category.findFirst({ where: { name: "Тұрғын үй", type: "expense" } });

  if (jalaky && tamaq && turgyn) {
    const existing = await prisma.transaction.count();
    if (existing === 0) {
      await prisma.transaction.createMany({
        data: [
          { title: "Жалақы", amount: 250000, type: "income", categoryId: jalaky.id, date: "2026-02-01" },
          { title: "Азық-түлік дүкені", amount: 15000, type: "expense", categoryId: tamaq.id, date: "2026-02-03" },
          { title: "Интернет", amount: 5000, type: "expense", categoryId: turgyn.id, date: "2026-02-05" },
        ],
      });
    }
  }

  console.log("✅ Seed аяқталды");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
