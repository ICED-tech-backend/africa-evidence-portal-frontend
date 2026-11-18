import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { EmptyState } from '@/components/ui/feedback';
import { Button } from '@/components/ui/button';

export function NotFound() {
  return (
    <EmptyState icon={<Compass />} title="Page not found" className="mt-6 bg-white" action={<Button asChild variant="primary" size="sm"><Link to="/">Go to dashboard</Link></Button>}>
      This link doesn’t match a screen in the Alpha.
    </EmptyState>
  );
}
