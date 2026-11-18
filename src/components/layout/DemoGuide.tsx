import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpenCheck, RotateCcw } from 'lucide-react';
import { useStore } from '@/app/store';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Notice, useToast } from '@/components/ui/feedback';

const SCENARIOS: { who: string; userId: string; title: string; start: string; steps: string[] }[] = [
  {
    who: 'Evidence curator', userId: 'u-curator', title: 'Bring new evidence in', start: '/ingestion',
    steps: ['Import 2 records from the mock OpenAlex search, or drop a PDF on the upload area (accept the upload declaration).', 'Watch them move from Processing to Awaiting assignment.', 'Open one, inspect AI confidence, and correct a field — the edit is logged in the audit trail.', 'Answer the open information request on AEP-0041 (Submissions tab).'],
  },
  {
    who: 'Evidence manager', userId: 'u-manager', title: 'Assign independent reviewers', start: '/screening?tab=assign',
    steps: ['In “Assign reviewers”, pick a record awaiting assignment.', 'Assign two reviewers — domain matches are suggested; policy decides how many are required.', 'Check reviewer workload and quality indicators on the Dashboard.'],
  },
  {
    who: 'Expert reviewer A', userId: 'u-rev-a', title: 'Independent review', start: '/screening',
    steps: ['Open AEP-0031 from “My reviews”.', 'Approve, edit or reject each AI suggestion; set eligibility; Submit.', 'Note you cannot see Reviewer B’s decisions — the record stays “In review” until both submit.'],
  },
  {
    who: 'Expert reviewer B', userId: 'u-rev-b', title: 'Create a disagreement', start: '/screening',
    steps: ['Open AEP-0031.', 'Change Study design to “RCT” (or any mandatory field), then Submit.', 'The system compares both reviews and escalates the disagreement to adjudication.'],
  },
  {
    who: 'Adjudicator', userId: 'u-adj', title: 'Resolve and verify', start: '/screening?tab=adjudication',
    steps: ['Open a disputed record (AEP-0031, or seeded AEP-0034 / 0036 / 0037).', 'Compare AI, Reviewer A and Reviewer B side by side; pick the final value per field and give a reason.', 'Record the decision — the record becomes Verified and appears in the Library and Gap Map.'],
  },
  {
    who: 'Evidence user / policymaker', userId: 'u-user', title: 'Explore and use evidence', start: '/gap-maps',
    steps: ['Click a gap-map cell to see the studies behind it; open a record.', 'Run a transferability check for that intervention in Tamale or Bamenda.', 'In Reports, preview a gap report; ask the assistant about digital learning in Ghana.'],
  },
  {
    who: 'System administrator', userId: 'u-admin', title: 'Configure the platform', start: '/admin',
    steps: ['Validation rules: change required reviewers or QC sampling (all values are demonstration settings).', 'Taxonomy: browse the draft hierarchy and versions; add a draft term.', 'Users: change role assignments and see the permission matrix.'],
  },
];

export function DemoGuide() {
  const [open, setOpen] = useState(false);
  const { actions } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  return (
    <>
      <Button variant="ghost" size="sm" className="hidden sm:inline-flex" onClick={() => setOpen(true)}>
        <BookOpenCheck /> Demo guide
      </Button>
      <Button variant="ghost" size="icon-sm" className="sm:hidden" aria-label="Demo guide" onClick={() => setOpen(true)}>
        <BookOpenCheck />
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        wide
        title="Demonstration scenarios"
        description="End-to-end walkthroughs using the seeded mock dataset. Each button switches the demo account and opens the right screen."
        footer={
          <Button
            variant="danger"
            onClick={() => {
              actions.reset();
              setOpen(false);
              nav('/');
              toast('Demo data reset to the original seed.', 'info');
            }}
          >
            <RotateCcw /> Reset demo data
          </Button>
        }
      >
        <Notice tone="prototype" className="mb-4">
          Changes are saved in this browser only. Use <strong>Reset demo data</strong> before a new demonstration.
        </Notice>
        <ol className="flex flex-col gap-3">
          {SCENARIOS.map((s, i) => (
            <li key={s.title} className="rounded-2xl border border-line-soft p-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="num grid size-7 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand-ink">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-3">{s.who}</p>
                  <p className="font-semibold">{s.title}</p>
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    actions.switchUser(s.userId);
                    setOpen(false);
                    nav(s.start);
                  }}
                >
                  Start as {s.who.toLowerCase()}
                </Button>
              </div>
              <ul className="mt-3 list-disc space-y-1 pl-12 text-sm text-ink-2">
                {s.steps.map((x) => <li key={x}>{x}</li>)}
              </ul>
            </li>
          ))}
        </ol>
      </Dialog>
    </>
  );
}
