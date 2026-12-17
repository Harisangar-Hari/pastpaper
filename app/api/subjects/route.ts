import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiHandler, readJson, requireAdmin } from "@/lib/api";
import { serializeSubject } from "@/lib/serializers";
import { subjectInputSchema } from "@/lib/validations";

export const GET = apiHandler(async () => {
  const subjects = await prisma.subject.findMany({
    orderBy: { nameEn: "asc" },
    include: { _count: { select: { topics: true, papers: true, generatedPapers: true } } },
  });
  return NextResponse.json(subjects.map(serializeSubject));
});

export const POST = apiHandler(async (req: NextRequest, _ctx, user) => {
  requireAdmin(user);
  const input = subjectInputSchema.parse(await readJson(req));
  const subject = await prisma.subject.create({
    data: { nameEn: input.nameEn, nameTa: input.nameTa?.trim() || null, code: input.code.toUpperCase() },
    include: { _count: { select: { topics: true, papers: true, generatedPapers: true } } },
  });
  return NextResponse.json(serializeSubject(subject), { status: 201 });
});
