import { FilterPanelSkeleton, PageHeaderSkeleton, TableSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="space-y-5">
      <PageHeaderSkeleton />
      <FilterPanelSkeleton />
      <TableSkeleton rows={6} />
    </div>
  );
}
