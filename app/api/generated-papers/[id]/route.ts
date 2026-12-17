import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiHandler } from "@/lib/api";
import { assertCanAccessPaper, getGeneratedPaperRow } from "@/lib/generated-server";
import { serializeGeneratedPaper } from "@/lib/serializers";

type Params = { id: string };

export const GET = apiHandler<Params>(async (_req, ctx, user) => {
  const { id } = await ctx.params;
  const row = await getGeneratedPaperRow(id);
  if (!row) throw new ApiError(404, "Generated paper not found");
  assertCanAccessPaper(row, user);
  return NextResponse.json(serializeGeneratedPaper(row));
});

export const DELETE = apiHandler<Params>(async (_req, ctx, user) => {
  const { id } = await ctx.params;
  const existing = await prisma.generatedPaper.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Generated paper not found");
  assertCanAccessPaper(existing, user);
  await prisma.$transaction([
    prisma.generatedPaperQuestion.deleteMany({ where: { generatedPaperId: id } }),
    prisma.generatedPaperSection.deleteMany({ where: { generatedPaperId: id } }),
    prisma.generatedPaper.delete({ where: { id } }),
  ]);
  return NextResponse.json({ ok: true });
});
