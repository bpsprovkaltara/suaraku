import { EmptyState, PageHeader } from "@bpsprovkaltara/design-system";

export function ComingSoon({ title, desc }: { title: string; desc?: string }) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={desc} />
      <EmptyState
        illustration="empty"
        title="Modul ini sedang dibangun"
        description="Segera hadir."
        compact
      />
    </div>
  );
}
