import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiHandler, readJson, requireAdmin } from "@/lib/api";
import { serializeSubject } from "@/lib/serializers";
import { subjectInputSchema } from "@/lib/validations";

type Params = { id: string };

export const PATCH = apiHandler<Params>(async (req: NextRequest, ctx, user) => {
  requireAdmin(user);
  const { id } = await ctx.params;
  const input = subjectInputSchema.parse(await readJson(req));
  const existing = await prisma.subject.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Subject not found");
  const subject = await prisma.subject.update({
    where: { id },
    data: { nameEn: input.nameEn, nameTa: input.nameTa?.trim() || null, code: input.code.toUpperCase() },
    include: { _count: { select: { topics: true, papers: true, generatedPapers: true } } },
  });
  return NextResponse.json(serializeSubject(subject));
});

export const DELETE = apiHandler<Params>(async (_req, ctx, user) => {
  requireAdmin(user);
  const { id } = await ctx.params;
  const existing = await prisma.subject.findUnique({
    where: { id },
    include: { _count: { select: { topics: true, papers: true, generatedPapers: true } } },
  });
  if (!existing) throw new ApiError(404, "Subject not found");
  const { topics, papers, generatedPapers } = existing._count;
  if (topics + papers + generatedPapers > 0) {
    throw new ApiError(
      409,
      "This subject still has topics, papers or generated papers. Remove those first."
    );
  }
  await prisma.subject.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});
