import { PageHeaderSkeleton, TableSkeleton, FilterPanelSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="space-y-5">
      <PageHeaderSkeleton />
      <FilterPanelSkeleton />
      <TableSkeleton rows={5} />
    </div>
  );
}
