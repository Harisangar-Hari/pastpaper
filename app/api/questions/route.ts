import { NextRequest, NextResponse } from "next/server";
import { apiHandler, readJson } from "@/lib/api";
import { listQuestions } from "@/lib/questions-server";
import { createQuestion } from "@/lib/question-write";
import { questionInputSchema, questionListQuerySchema } from "@/lib/validations";

export const GET = apiHandler(async (req: NextRequest) => {
  const raw: Record<string, string> = {};
  req.nextUrl.searchParams.forEach((value, key) => {
    if (value !== "") raw[key] = value;
  });
  const query = questionListQuerySchema.parse(raw);
  const result = await listQuestions(query);
  return NextResponse.json(result);
});

export const POST = apiHandler(async (req: NextRequest, _ctx, user) => {
  const input = questionInputSchema.parse(await readJson(req));
  const question = await createQuestion(input, user);
  return NextResponse.json(question, { status: 201 });
});
