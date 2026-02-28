import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";

const adapter = new PrismaBetterSqlite3({ url: `file:${path.resolve("dev.db")}` });
const prisma = new PrismaClient({ adapter });

const INCOME_CATEGORIES = ["Жалақы", "Фриланс", "Бизнес", "Инвестиция", "Сыйлық", "Зейнетақы", "Басқа"];
const EXPENSE_CATEGORIES = ["Тамақ", "Көлік", "Тұрғын үй", "Денсаулық", "Оқу", "Киім", "Ойын-сауық", "Коммуналдық", "Байланыс", "Басқа"];

async function main() {
  // Seed categories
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

  // Demo user
  const demoEmail = "demo@budget.kz";
  const existing = await prisma.user.findUnique({ where: { email: demoEmail } });
  let userId: string;

  if (!existing) {
    const hashed = await bcrypt.hash("demo1234", 12);
    const user = await prisma.user.create({
      data: { email: demoEmail, name: "Demo қолданушы", password: hashed, emailVerified: true },
    });
    userId = user.id;
  } else {
    userId = existing.id;
    if (!existing.emailVerified) {
      await prisma.user.update({ where: { id: userId }, data: { emailVerified: true } });
    }
  }

  // Sample transactions
  const jalaky = await prisma.category.findFirst({ where: { name: "Жалақы", type: "income" } });
  const tamaq = await prisma.category.findFirst({ where: { name: "Тамақ", type: "expense" } });
  const turgyn = await prisma.category.findFirst({ where: { name: "Тұрғын үй", type: "expense" } });

  if (jalaky && tamaq && turgyn) {
    const count = await prisma.transaction.count({ where: { userId } });
    if (count === 0) {
      await prisma.transaction.createMany({
        data: [
          { title: "Жалақы", amount: 250000, type: "income", categoryId: jalaky.id, date: "2026-02-01", userId },
          { title: "Азық-түлік дүкені", amount: 15000, type: "expense", categoryId: tamaq.id, date: "2026-02-03", userId },
          { title: "Интернет", amount: 5000, type: "expense", categoryId: turgyn.id, date: "2026-02-05", userId },
        ],
      });
    }
  }

  console.log("✅ Seed аяқталды");
  console.log("📧 Demo: demo@budget.kz / demo1234");
}

main().catch(console.error).finally(() => prisma.$disconnect());
