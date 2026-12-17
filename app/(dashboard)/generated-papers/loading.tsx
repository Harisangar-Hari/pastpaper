import { CardListSkeleton, PageHeaderSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <div>
      <PageHeaderSkeleton />
      <CardListSkeleton count={4} />
    </div>
  );
}
