import { useState } from 'react';
import { Save } from 'lucide-react';
import { useStore } from '@/app/store';
import { Panel, PanelBody, PanelHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox, Field, Input, Segmented, Select } from '@/components/ui/form';
import { Notice, useToast } from '@/components/ui/feedback';
import { FIELD_DEFS, FIELD_LABEL } from '@/data/fields';
import { fmtDateTime } from '@/utils';
import type { ValidationPolicy } from '@/types';

export function ValidationTab() {
  const { state, actions, can, user } = useStore();
  const toast = useToast();
  const [p, setP] = useState<ValidationPolicy>(state.policy);
  const editable = can('admin.validation');
  const dirty = JSON.stringify(p) !== JSON.stringify(state.policy);

  const Proposed = () => <Badge tone="demo">Demonstration setting</Badge>;

  return (
    <div className="flex flex-col gap-3.5">
      <Notice tone="prototype" title="None of these values are approved production rules">
        The Alpha defaults to two independent reviews for the core validation scenario. A 70% review-coverage threshold has been discussed as a possible baseline, but its meaning is not yet agreed. Changes apply to records assigned <em>after</em> saving; records already in review keep the number of reviews fixed at assignment.
      </Notice>
      <div className="grid gap-3.5 xl:grid-cols-2">
        <Panel>
          <PanelHeader title="Independent review" actions={<Proposed />} />
          <PanelBody className="flex flex-col gap-5">
            <Field label="Required independent reviewers per record">
              <Segmented label="Required reviewers" value={String(p.requiredReviewers)} onChange={(v) => editable && setP({ ...p, requiredReviewers: +v as 1 | 2 | 3 })} options={[{ value: '1', label: '1' }, { value: '2', label: '2 (Alpha default)' }, { value: '3', label: '3' }]} />
            </Field>
            <Field label={<>Review coverage <span className="num">{p.reviewCoveragePct}%</span></>} hint="Proposed interpretation: share of records routed to full independent review; the rest take a single review plus QC sampling. 70% has been discussed — definition pending.">
              <input type="range" min={50} max={100} step={5} disabled={!editable} value={p.reviewCoveragePct} onChange={(e) => setP({ ...p, reviewCoveragePct: +e.target.value })} className="w-full accent-brand" aria-label="Review coverage percent" />
              <div className="flex justify-between text-xs text-ink-3"><span>50%</span><span className="font-semibold">70% (discussed)</span><span>100% (Alpha)</span></div>
            </Field>
            <Checkbox checked disabled label={<><strong>Blind review</strong> — reviewers can’t see each other’s decisions before submitting (always on)</>} />
            <Checkbox checked={p.allowAdjudicatorWhoReviewed} disabled={!editable} onChange={(e) => setP({ ...p, allowAdjudicatorWhoReviewed: e.target.checked })} label="Allow an adjudicator to resolve a record they reviewed" />
          </PanelBody>
        </Panel>
        <Panel>
          <PanelHeader title="Disagreement & quality control" actions={<Proposed />} />
          <PanelBody className="flex flex-col gap-5">
            <Field label="Disagreement escalation" htmlFor="esc">
              <Select id="esc" disabled={!editable} value={p.escalation} onChange={(e) => setP({ ...p, escalation: e.target.value as ValidationPolicy['escalation'] })}>
                <option value="adjudicator">Escalate to an adjudicator</option>
                <option value="third_reviewer" disabled>Add a third independent reviewer first (not in Alpha)</option>
              </Select>
            </Field>
            <Field label={<>AI confidence flag below <span className="num">{Math.round(p.aiConfidenceFlag * 100)}%</span></>} hint="Fields under this confidence are flagged to reviewers and curators.">
              <input type="range" min={0.5} max={0.95} step={0.05} disabled={!editable} value={p.aiConfidenceFlag} onChange={(e) => setP({ ...p, aiConfidenceFlag: +e.target.value })} className="w-full accent-brand" aria-label="AI confidence flag threshold" />
            </Field>
            <Field label="Quality-control sampling (% of verified records)" htmlFor="qc">
              <Input id="qc" type="number" min={0} max={100} disabled={!editable} value={p.qcSamplingPct} onChange={(e) => setP({ ...p, qcSamplingPct: Math.max(0, Math.min(100, +e.target.value)) })} className="max-w-[140px]" />
            </Field>
            <Checkbox checked={p.autoPublishVerified} disabled={!editable} onChange={(e) => setP({ ...p, autoPublishVerified: e.target.checked })} label="Publish verified records to evidence users automatically" />
          </PanelBody>
        </Panel>
        <Panel className="xl:col-span-2">
          <PanelHeader title="Mandatory verification fields" description="Reviewers must agree on these (and on eligibility); any difference escalates. Differences on other fields are recorded as non-blocking." actions={<Proposed />} />
          <PanelBody className="flex flex-wrap gap-x-6 gap-y-2">
            {FIELD_DEFS.map((f) => (
              <Checkbox key={f.key} disabled={!editable} checked={p.mandatoryFields.includes(f.key)} onChange={() => setP({ ...p, mandatoryFields: p.mandatoryFields.includes(f.key) ? p.mandatoryFields.filter((x) => x !== f.key) : [...p.mandatoryFields, f.key] })} label={FIELD_LABEL[f.key]} />
            ))}
          </PanelBody>
        </Panel>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {editable ? (
          <>
            <Button variant="primary" disabled={!dirty} onClick={() => { actions.updatePolicy(p, `Validation policy updated: ${p.requiredReviewers} reviewers, ${p.reviewCoveragePct}% coverage, flag <${Math.round(p.aiConfidenceFlag * 100)}%, QC ${p.qcSamplingPct}%`); toast('Validation policy saved (demonstration).'); }}><Save /> Save policy</Button>
            {dirty && <Button onClick={() => setP(state.policy)}>Discard changes</Button>}
          </>
        ) : <Badge tone="outline">Read-only for your role</Badge>}
        <span className="text-xs text-ink-3">Last changed {fmtDateTime(state.policy.updatedAt)} by {user(state.policy.updatedBy)?.name}</span>
      </div>
    </div>
  );
}
