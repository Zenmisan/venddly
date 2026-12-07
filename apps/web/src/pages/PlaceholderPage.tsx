import { LayoutTemplate } from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState';
import { copy } from '../copy/en';

/** Stand-in for screens that will be built from the Venddly Design Figma file. */
export function PlaceholderPage({ title }: { title: string }) {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <div className="rounded-lg border border-dashed border-line">
        <EmptyState icon={LayoutTemplate} title={title} body={copy.placeholder.body} />
      </div>
    </section>
  );
}
