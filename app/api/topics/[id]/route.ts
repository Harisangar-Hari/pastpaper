import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiHandler, readJson, requireAdmin } from "@/lib/api";
import { serializeTopic } from "@/lib/serializers";
import { topicInputSchema } from "@/lib/validations";

type Params = { id: string };

async function wouldCreateCycle(topicId: string, newParentId: string): Promise<boolean> {
  let current: string | null = newParentId;
  const seen = new Set<string>();
  while (current) {
    if (current === topicId) return true;
    if (seen.has(current)) return true;
    seen.add(current);
    const parent: { parentTopicId: string | null } | null = await prisma.topic.findUnique({
      where: { id: current },
      select: { parentTopicId: true },
    });
    current = parent?.parentTopicId ?? null;
  }
  return false;
}

export const PATCH = apiHandler<Params>(async (req: NextRequest, ctx, user) => {
  requireAdmin(user);
  const { id } = await ctx.params;
  const existing = await prisma.topic.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Topic not found");
  const input = topicInputSchema.parse(await readJson(req));

  if (input.parentTopicId === id) throw new ApiError(422, "A topic cannot be its own parent");
  if (input.parentTopicId) {
    const parent = await prisma.topic.findUnique({ where: { id: input.parentTopicId } });
    if (!parent || parent.subjectId !== existing.subjectId) {
      throw new ApiError(422, "The parent topic must belong to the same subject");
    }
    if (await wouldCreateCycle(id, input.parentTopicId)) {
      throw new ApiError(422, "A topic cannot be moved under one of its own subtopics");
    }
  }

  const topic = await prisma.topic.update({
    where: { id },
    data: {
      nameEn: input.nameEn,
      nameTa: input.nameTa?.trim() || null,
      parentTopicId: input.parentTopicId || null,
    },
    include: { subject: { select: { id: true, nameEn: true, nameTa: true, code: true } } },
  });
  return NextResponse.json(serializeTopic(topic));
});

export const DELETE = apiHandler<Params>(async (_req, ctx, user) => {
  requireAdmin(user);
  const { id } = await ctx.params;
  const existing = await prisma.topic.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Topic not found");
  await prisma.$transaction([
    prisma.topic.updateMany({ where: { parentTopicId: id }, data: { parentTopicId: null } }),
    prisma.topic.delete({ where: { id } }),
  ]);
  return NextResponse.json({ ok: true });
});
