import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiHandler, canManage, readJson } from "@/lib/api";
import { paperInclude, serializePaper } from "@/lib/serializers";
import { paperInputSchema } from "@/lib/validations";

type Params = { id: string };

export const PATCH = apiHandler<Params>(async (req: NextRequest, ctx, user) => {
  const { id } = await ctx.params;
  const existing = await prisma.paper.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Paper not found");
  if (!canManage(existing.createdBy, user)) throw new ApiError(403, "You can only edit papers that you created");

  const input = paperInputSchema.parse(await readJson(req));
  const subject = await prisma.subject.findUnique({ where: { id: input.subjectId } });
  if (!subject) throw new ApiError(422, "The selected subject does not exist");

  // Keep topic subjects consistent: if the subject changes while questions exist, reject.
  if (input.subjectId !== existing.subjectId) {
    const count = await prisma.question.count({ where: { paperId: id } });
    if (count > 0) {
      throw new ApiError(409, "This paper already has questions. Move or delete them before changing its subject.");
    }
  }

  const paper = await prisma.paper.update({
    where: { id },
    data: {
      subjectId: input.subjectId,
      year: input.year,
      term: input.term,
      paperName: input.paperName,
      modelType: input.modelType?.trim() || null,
      language: input.language?.trim() || null,
    },
    include: paperInclude,
  });
  return NextResponse.json(serializePaper(paper));
});

export const DELETE = apiHandler<Params>(async (_req, ctx, user) => {
  const { id } = await ctx.params;
  const existing = await prisma.paper.findUnique({
    where: { id },
    include: { _count: { select: { questions: true } } },
  });
  if (!existing) throw new ApiError(404, "Paper not found");
  if (!canManage(existing.createdBy, user)) throw new ApiError(403, "You can only delete papers that you created");
  if (existing._count.questions > 0) {
    throw new ApiError(
      409,
      `This paper still has ${existing._count.questions} question(s) linked to it (including deleted ones). It cannot be removed.`
    );
  }
  await prisma.paper.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});
