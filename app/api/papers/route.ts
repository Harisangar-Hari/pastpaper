import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiHandler, readJson } from "@/lib/api";
import { paperInclude, serializePaper } from "@/lib/serializers";
import { paperInputSchema } from "@/lib/validations";

export const GET = apiHandler(async (req: NextRequest) => {
  const subjectId = req.nextUrl.searchParams.get("subjectId") || undefined;
  const papers = await prisma.paper.findMany({
    where: subjectId ? { subjectId } : undefined,
    include: paperInclude,
    orderBy: [{ year: "desc" }, { paperName: "asc" }],
  });
  return NextResponse.json(papers.map(serializePaper));
});

export const POST = apiHandler(async (req: NextRequest, _ctx, user) => {
  const input = paperInputSchema.parse(await readJson(req));
  const subject = await prisma.subject.findUnique({ where: { id: input.subjectId } });
  if (!subject) throw new ApiError(422, "The selected subject does not exist");
  const paper = await prisma.paper.create({
    data: {
      subjectId: input.subjectId,
      year: input.year,
      term: input.term,
      paperName: input.paperName,
      modelType: input.modelType?.trim() || null,
      language: input.language?.trim() || null,
      createdBy: user.id,
    },
    include: paperInclude,
  });
  return NextResponse.json(serializePaper(paper), { status: 201 });
});
