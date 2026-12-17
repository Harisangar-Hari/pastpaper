import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiHandler, readJson, requireAdmin } from "@/lib/api";
import { serializeTopic } from "@/lib/serializers";
import { topicInputSchema } from "@/lib/validations";

export const GET = apiHandler(async (req: NextRequest) => {
  const subjectId = req.nextUrl.searchParams.get("subjectId") || undefined;
  const topics = await prisma.topic.findMany({
    where: subjectId ? { subjectId } : undefined,
    orderBy: [{ nameEn: "asc" }],
    include: {
      subject: { select: { id: true, nameEn: true, nameTa: true, code: true } },
      _count: { select: { questions: true } },
    },
  });
  return NextResponse.json(topics.map(serializeTopic));
});

export const POST = apiHandler(async (req: NextRequest, _ctx, user) => {
  requireAdmin(user);
  const input = topicInputSchema.parse(await readJson(req));
  const subject = await prisma.subject.findUnique({ where: { id: input.subjectId } });
  if (!subject) throw new ApiError(422, "The selected subject does not exist");
  if (input.parentTopicId) {
    const parent = await prisma.topic.findUnique({ where: { id: input.parentTopicId } });
    if (!parent || parent.subjectId !== input.subjectId) {
      throw new ApiError(422, "The parent topic must belong to the same subject");
    }
  }
  const topic = await prisma.topic.create({
    data: {
      subjectId: input.subjectId,
      nameEn: input.nameEn,
      nameTa: input.nameTa?.trim() || null,
      parentTopicId: input.parentTopicId || null,
    },
    include: { subject: { select: { id: true, nameEn: true, nameTa: true, code: true } } },
  });
  return NextResponse.json(serializeTopic(topic), { status: 201 });
});
