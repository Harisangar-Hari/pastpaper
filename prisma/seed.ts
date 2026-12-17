import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const ADMIN_EMAIL = "admin@pastpaper.lk";
const ADMIN_PASSWORD = "Admin@12345";
const TEACHER_EMAIL = "teacher@pastpaper.lk";
const TEACHER_PASSWORD = "Teacher@12345";

async function main() {
  console.log("Seeding PastPaper…");

  const adminHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const teacherHash = await bcrypt.hash(TEACHER_PASSWORD, 12);

  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { name: "Admin Teacher", role: "ADMIN", passwordHash: adminHash },
    create: { name: "Admin Teacher", email: ADMIN_EMAIL, role: "ADMIN", passwordHash: adminHash },
  });
  await prisma.user.upsert({
    where: { email: TEACHER_EMAIL },
    update: { name: "Nimal Teacher", role: "TEACHER", passwordHash: teacherHash },
    create: { name: "Nimal Teacher", email: TEACHER_EMAIL, role: "TEACHER", passwordHash: teacherHash },
  });

  // Question types
  for (const def of [
    { name: "MCQ", isMcq: true },
    { name: "Structured", isMcq: false },
    { name: "Essay", isMcq: false },
  ]) {
    await prisma.questionType.upsert({
      where: { name: def.name },
      update: {},
      create: { name: def.name, isMcq: def.isMcq, createdBy: admin.id },
    });
  }

  console.log("\nSeed complete.");
  console.log("──────────────────────────────────────────────");
  console.log("ADMIN   :", ADMIN_EMAIL, "/", ADMIN_PASSWORD);
  console.log("TEACHER :", TEACHER_EMAIL, "/", TEACHER_PASSWORD);
  console.log("──────────────────────────────────────────────\n");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
