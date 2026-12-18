import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from './card';

type StatCardProps = {
  label: string;
  value: ReactNode;
  description: ReactNode;
  icon: LucideIcon;
  iconClassName: string;
};

function StatCard({ label, value, description, icon: Icon, iconClassName }: StatCardProps) {
  return (
    <Card className="h-full">
      <CardContent className="grid min-h-27 grid-cols-[minmax(0,1fr)_auto] grid-rows-[40px_32px_minmax(32px,1fr)] gap-x-3 p-5 sm:p-5">
        <dt className="row-start-1 min-w-0 text-sm font-medium leading-5 text-muted-foreground">{label}</dt>
        <span className={`row-span-2 row-start-1 grid size-10 place-items-center rounded-xl ${iconClassName}`}>
          <Icon className="size-5" />
        </span>
        <dd className="col-start-1 row-start-2 min-w-0 self-center truncate text-2xl font-bold leading-8 tracking-tight">{value}</dd>
        <dd className="col-span-2 row-start-3 mt-1 min-h-8 text-xs leading-4 text-muted-foreground">{description}</dd>
      </CardContent>
    </Card>
  );
}

export { StatCard };
