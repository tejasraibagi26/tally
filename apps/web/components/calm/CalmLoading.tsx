import { Skeleton } from "@/components/ui/Skeleton";

export function CalmLoading() {
  return (
    <div className="ui-page flex flex-col gap-6" aria-busy="true">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-14 w-64" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <Skeleton className="h-[320px]" />
        <Skeleton className="h-[320px]" />
      </div>
    </div>
  );
}
