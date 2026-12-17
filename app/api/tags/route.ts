import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiHandler } from "@/lib/api";

export const GET = apiHandler(async (req: NextRequest) => {
  const subjectId = req.nextUrl.searchParams.get("subjectId") || undefined;
  const tags = await prisma.questionTag.findMany({
    where: {
      question: {
        deletedAt: null,
        ...(subjectId ? { paper: { subjectId } } : {}),
      },
    },
    select: { tag: true },
    distinct: ["tag"],
    orderBy: { tag: "asc" },
  });
  return NextResponse.json({ tags: tags.map((t) => t.tag) });
});
