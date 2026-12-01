import { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  cta?: { label: string; onClick: () => void; icon?: ReactNode };
  secondary?: { label: string; onClick: () => void };
}

/**
 * Reusable empty state that always offers a clear next action.
 * Use everywhere a list/feed renders zero results.
 */
export default function EmptyState({ icon: Icon, title, description, cta, secondary }: EmptyStateProps) {
  return (
    <div className="text-center py-16 px-6 max-w-sm mx-auto">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-4">
        <Icon className="w-7 h-7 text-primary" />
      </div>
      <h3 className="font-display text-xl font-semibold text-foreground">{title}</h3>
      <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{description}</p>
      {cta && (
        <Button
          onClick={cta.onClick}
          className="mt-5 h-11 px-6 rounded-full bg-gradient-primary shadow-primary font-semibold gap-2"
        >
          {cta.icon}
          {cta.label}
        </Button>
      )}
      {secondary && (
        <button
          onClick={secondary.onClick}
          className="block mx-auto mt-3 text-xs uppercase tracking-wider text-muted-foreground hover:text-primary transition-colors"
        >
          {secondary.label}
        </button>
      )}
    </div>
  );
}
