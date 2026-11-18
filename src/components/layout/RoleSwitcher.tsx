import * as M from '@radix-ui/react-dropdown-menu';
import { Check, ChevronDown, FlaskConical } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '@/app/store';
import { ROLES } from '@/data/people';
import { Avatar, useToast } from '@/components/ui/feedback';
import { cn } from '@/utils';

export function roleNames(ids: string[]) {
  return ids.map((id) => ROLES.find((r) => r.id === id)?.short ?? id).join(' · ');
}

export function RoleSwitcher() {
  const { state, me, actions } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  return (
    <M.Root>
      <M.Trigger
        className="flex h-11 max-w-[260px] items-center gap-2 rounded-full border border-dashed border-warn bg-warn-soft/60 py-1 pl-1.5 pr-3 text-left hover:bg-warn-soft"
        aria-label={`Demo role switcher. Viewing as ${me.name}`}
      >
        <Avatar initials={me.initials} className="size-8" />
        <span className="hidden min-w-0 flex-col leading-tight sm:flex">
          <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-warn-ink"><FlaskConical className="size-3" />Demo · viewing as</span>
          <span className="truncate text-sm font-semibold">{me.name}</span>
        </span>
        <ChevronDown className="size-4 shrink-0 text-ink-3" />
      </M.Trigger>
      <M.Portal>
        <M.Content align="end" sideOffset={8} className="z-50 w-[min(92vw,380px)] rounded-2xl border border-line bg-white p-2 shadow-pop">
          <div className="px-2 pb-2 pt-1">
            <p className="text-xs font-bold uppercase tracking-wider text-warn-ink">Prototype role switcher</p>
            <p className="mt-0.5 text-xs text-ink-3">Preview the platform as different demo accounts. This is not authentication — permissions here are front-end only.</p>
          </div>
          <M.Separator className="my-1 h-px bg-line-soft" />
          {state.users.filter((u) => u.status !== 'suspended').map((u) => (
            <M.Item
              key={u.id}
              onSelect={() => {
                actions.switchUser(u.id);
                nav('/');
                toast(<>Now viewing as <strong>{u.name}</strong> ({roleNames(u.roles)})</>, 'info');
              }}
              className={cn('flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2 outline-none data-[highlighted]:bg-sunken', u.id === me.id && 'bg-brand-soft/60')}
            >
              <Avatar initials={u.initials} tone={u.roles.length > 1 ? 'ai' : 'brand'} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{u.name}{u.status === 'invited' && <span className="ml-1 text-xs font-normal text-ink-3">(invited)</span>}</span>
                <span className="block truncate text-xs text-ink-3">{roleNames(u.roles)} — {u.persona}</span>
              </span>
              {u.id === me.id && <Check className="size-4 text-brand" aria-label="current" />}
            </M.Item>
          ))}
        </M.Content>
      </M.Portal>
    </M.Root>
  );
}
