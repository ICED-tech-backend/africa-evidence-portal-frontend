import { useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import * as D from '@radix-ui/react-dialog';
import { Menu, X } from 'lucide-react';
import { useStore } from '@/app/store';
import { NAV } from './nav';
import { cn } from '@/utils';
import { RoleSwitcher } from './RoleSwitcher';
import { DemoGuide } from './DemoGuide';
import { useMyTasks } from '@/hooks/useMyTasks';

function BrandMark() {
  return (
    <span className="grid size-10 shrink-0 grid-cols-2 gap-[3px] rounded-[13px] bg-brand p-2.5" aria-hidden>
      <span className="rounded-[2px] bg-white" />
      <span className="rounded-[2px] bg-white/45" />
      <span className="rounded-[2px] bg-white/45" />
      <span className="rounded-[2px] bg-white" />
    </span>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { can } = useStore();
  const tasks = useMyTasks();
  const items = NAV.filter((n) => n.any.some((p) => can(p)));
  const groups = ['Overview', 'Workflow', 'Explore', 'System'] as const;
  return (
    <div className="flex h-full flex-col gap-6 px-3.5 py-5">
      <div className="flex items-center gap-3 px-2">
        <BrandMark />
        <div className="leading-tight">
          <div className="font-display text-base font-semibold">Africa Evidence</div>
          <div className="font-display text-base text-ink-3">Portal <span className="ml-1 rounded bg-sunken px-1.5 py-0.5 align-middle font-sans text-[10px] font-bold uppercase tracking-wider text-ink-2">Alpha</span></div>
        </div>
      </div>
      <nav aria-label="Main" className="flex flex-col gap-5">
        {groups.map((g) => {
          const gi = items.filter((i) => i.group === g);
          if (!gi.length) return null;
          return (
            <div key={g}>
              {g !== 'Overview' && <div className="px-3.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-3">{g}</div>}
              <ul className="flex flex-col gap-0.5">
                {gi.map((i) => {
                  const count = i.to === '/screening' ? tasks.screening : i.to === '/ingestion' ? tasks.ingestion : 0;
                  return (
                    <li key={i.to}>
                      <NavLink
                        to={i.to}
                        end={i.to === '/'}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                          cn(
                            'flex h-11 items-center gap-3 rounded-2xl px-3.5 text-sm font-semibold text-ink-2 transition-colors hover:bg-sunken [&_svg]:size-[18px]',
                            isActive && 'bg-brand text-white hover:bg-brand',
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <i.icon aria-hidden />
                            <span className="flex-1 truncate">{i.label}</span>
                            {count > 0 && (
                              <span className={cn('num grid h-[22px] min-w-[24px] place-items-center rounded-full px-1.5 text-xs font-semibold', isActive ? 'bg-white/20 text-white' : 'bg-warn-soft text-warn-ink')} aria-label={`${count} tasks`}>
                                {count}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
      <div className="mt-auto rounded-2xl bg-sunken p-3 text-xs leading-relaxed text-ink-3">
        Alpha prototype. All records are <strong className="text-ink-2">illustrative mock data</strong>; AI features are simulated.
      </div>
    </div>
  );
}

export function AppShell() {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const title = useMemo(() => NAV.find((n) => (n.to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(n.to)))?.label ?? 'Africa Evidence Portal', [loc.pathname]);

  return (
    <div className="min-h-screen lg:flex lg:gap-3.5 lg:p-3.5">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-full focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
      <aside className="sticky top-3.5 hidden h-[calc(100vh-28px)] w-[264px] shrink-0 overflow-y-auto rounded-[26px] bg-white lg:block scroll-thin">
        <SidebarContent />
      </aside>

      <D.Root open={open} onOpenChange={setOpen}>
        <D.Portal>
          <D.Overlay className="fixed inset-0 z-50 bg-ink/30 lg:hidden" />
          <D.Content className="fixed inset-y-0 left-0 z-50 w-[280px] overflow-y-auto bg-white lg:hidden" aria-describedby={undefined}>
            <D.Title className="sr-only">Navigation</D.Title>
            <D.Close className="absolute right-3 top-4 grid size-9 place-items-center rounded-full border border-line" aria-label="Close menu"><X className="size-4" /></D.Close>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </D.Content>
        </D.Portal>
      </D.Root>

      <div className="flex min-w-0 flex-1 flex-col gap-3.5">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-line bg-white/95 px-3 backdrop-blur lg:static lg:h-[72px] lg:rounded-[26px] lg:border-0 lg:px-5">
          <button className="grid size-10 place-items-center rounded-full border border-line lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
            <Menu className="size-5" />
          </button>
          <div className="min-w-0 flex-1 truncate font-display text-lg font-medium lg:text-xl">{title}</div>
          <DemoGuide />
          <RoleSwitcher />
        </header>
        <main id="main" className="min-w-0 flex-1 px-4 pb-10 lg:px-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
