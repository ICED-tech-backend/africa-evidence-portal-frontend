import { useState } from 'react';
import { Check, Info } from 'lucide-react';
import { useStore } from '@/app/store';
import { ALL_PERMISSIONS, ROLES, permissionsFor } from '@/data/people';
import { Panel, PanelBody, PanelHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, Notice, useToast } from '@/components/ui/feedback';
import { Checkbox, Field, Select } from '@/components/ui/form';
import { Table, Td, Th, Tr } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { cn, uniq } from '@/utils';
import type { RoleId } from '@/types';

const DOMAINS = ['Education', 'Health', 'Agriculture', 'Social protection', 'WASH', 'Livelihoods & finance'];

export function UsersTab() {
  const { state, actions, can } = useStore();
  const toast = useToast();
  const [sel, setSel] = useState(state.users[0].id);
  const [showMatrix, setShowMatrix] = useState(false);
  const u = state.users.find((x) => x.id === sel)!;
  const perms = permissionsFor(u.roles, state.matrix);
  const editable = can('admin.users');
  const groups = uniq(ALL_PERMISSIONS.map((p) => p.group));

  return (
    <div className="flex flex-col gap-3.5">
      <Notice tone="prototype">Role assignment here changes the demo’s front-end permissions only. Production access control must be enforced by the Django backend.</Notice>
      <div className="grid gap-3.5 xl:grid-cols-5">
        <Panel className="xl:col-span-3">
          <PanelHeader title="User directory" description={`${state.users.length} accounts (demo)`} actions={<Button size="sm" disabled title="Prototype">Invite user (prototype)</Button>} />
          <PanelBody>
            <Table>
              <thead><tr><Th>User</Th><Th>Roles</Th><Th className="hidden md:table-cell">Status</Th></tr></thead>
              <tbody>
                {state.users.map((x) => (
                  <Tr key={x.id} className={cn('cursor-pointer', x.id === sel && 'bg-brand-soft/40')} onClick={() => setSel(x.id)}>
                    <Td>
                      <button className="flex items-center gap-3 text-left" onClick={() => setSel(x.id)}>
                        <Avatar initials={x.initials} tone={x.roles.length > 1 ? 'ai' : 'brand'} />
                        <span><span className="block font-semibold">{x.name}</span><span className="block text-xs text-ink-3">{x.title} · {x.organisation}</span></span>
                      </button>
                    </Td>
                    <Td><div className="flex flex-wrap gap-1">{x.roles.map((r) => <Badge key={r} tone="brand">{ROLES.find((y) => y.id === r)?.short}</Badge>)}</div></Td>
                    <Td className="hidden md:table-cell"><Badge tone={x.status === 'active' ? 'ok' : x.status === 'invited' ? 'warn' : 'bad'}>{x.status}</Badge></Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </PanelBody>
        </Panel>
        <Panel className="xl:col-span-2">
          <PanelHeader title={u.name} description={`${u.email} · ${u.organisation}`} />
          <PanelBody className="flex flex-col gap-4">
            <fieldset disabled={!editable}>
              <legend className="mb-2 text-xs font-semibold text-ink-2">Functional roles (combine freely)</legend>
              <div className="flex flex-col gap-2">
                {ROLES.map((r) => (
                  <Checkbox
                    key={r.id}
                    checked={u.roles.includes(r.id)}
                    onChange={() => {
                      const next: RoleId[] = u.roles.includes(r.id) ? u.roles.filter((x) => x !== r.id) : [...u.roles, r.id];
                      actions.setUserRoles(u.id, next);
                      toast(`${u.name}: ${u.roles.includes(r.id) ? 'removed' : 'added'} ${r.name}`, 'info');
                    }}
                    label={<><span className="font-semibold text-ink">{r.name}</span><span className="block text-xs text-ink-3">{r.description}</span></>}
                  />
                ))}
              </div>
            </fieldset>
            <fieldset disabled={!editable}>
              <legend className="mb-2 text-xs font-semibold text-ink-2">Domain expertise</legend>
              <div className="flex flex-wrap gap-1.5">
                {DOMAINS.map((d) => {
                  const on = u.domains.includes(d);
                  return <button key={d} type="button" aria-pressed={on} onClick={() => actions.setUserDomains(u.id, on ? u.domains.filter((x) => x !== d) : [...u.domains, d])} className={cn('rounded-full border px-3 py-1 text-xs font-semibold', on ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line text-ink-2')}>{on && <Check className="mr-1 inline size-3" />}{d}</button>;
                })}
              </div>
            </fieldset>
            <Field label="Account status" htmlFor="ust">
              <Select id="ust" disabled={!editable} value={u.status} onChange={(e) => actions.setUserStatus(u.id, e.target.value as typeof u.status)}>
                <option value="active">Active</option><option value="invited">Invited</option><option value="suspended">Suspended</option>
              </Select>
            </Field>
            <div>
              <p className="mb-2 text-xs font-semibold text-ink-2">Permission summary <span className="font-normal text-ink-3">({perms.size} combined from {u.roles.length} role{u.roles.length === 1 ? '' : 's'})</span></p>
              <div className="flex flex-col gap-2">
                {groups.map((g) => {
                  const ps = ALL_PERMISSIONS.filter((p) => p.group === g && perms.has(p.id));
                  if (!ps.length) return null;
                  return <div key={g}><p className="text-xs text-ink-3">{g}</p><div className="mt-1 flex flex-wrap gap-1">{ps.map((p) => <Badge key={p.id} tone="outline">{p.label}</Badge>)}</div></div>;
                })}
              </div>
            </div>
          </PanelBody>
        </Panel>
      </div>

      <Panel>
        <PanelHeader title="Role permission matrix" description="Configurable mapping from functional roles to permissions. UI decisions read permissions, never role names." actions={<Button size="sm" onClick={() => setShowMatrix((s) => !s)}>{showMatrix ? 'Hide' : 'Show'} matrix</Button>} />
        {showMatrix && (
          <PanelBody>
            <div className="scroll-thin overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead>
                  <tr><th className="sticky left-0 bg-white py-2 pr-3 text-left text-xs font-semibold text-ink-3">Permission</th>{ROLES.map((r) => <th key={r.id} className="px-2 py-2 text-center text-xs font-semibold text-ink-3">{r.short}</th>)}</tr>
                </thead>
                <tbody>
                  {ALL_PERMISSIONS.map((p) => (
                    <tr key={p.id} className="border-t border-line-soft">
                      <td className="sticky left-0 bg-white py-1.5 pr-3"><span className="text-ink-2">{p.label}</span> <span className="font-mono text-[11px] text-ink-3">{p.id}</span></td>
                      {ROLES.map((r) => {
                        const on = state.matrix[r.id].includes(p.id);
                        return (
                          <td key={r.id} className="px-2 py-1.5 text-center">
                            <input type="checkbox" className="size-4 accent-brand" checked={on} disabled={!editable} aria-label={`${r.name}: ${p.label}`} onChange={() => actions.togglePermission(r.id, p.id)} />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-3"><Info className="size-3.5" />Changes apply immediately to every user holding that role (demo).</p>
          </PanelBody>
        )}
      </Panel>
    </div>
  );
}
