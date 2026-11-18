import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useStore } from './store';
import type { Permission } from '@/types';
import { EmptyState } from '@/components/ui/feedback';
import { Button } from '@/components/ui/button';

/** Demo-only route guard. Real access control must be enforced by the backend. */
export function RequirePermission({ any, children }: { any: Permission[]; children: ReactNode }) {
  const { can, me } = useStore();
  if (any.some((p) => can(p))) return <>{children}</>;
  return (
    <EmptyState icon={<Lock />} title="Not available for this account" className="mt-6 bg-white">
      {me.name}’s demo roles don’t include access to this area. Switch account with the demo role switcher.
      <div className="mt-3"><Button asChild variant="secondary" size="sm"><Link to="/">Back to dashboard</Link></Button></div>
    </EmptyState>
  );
}
