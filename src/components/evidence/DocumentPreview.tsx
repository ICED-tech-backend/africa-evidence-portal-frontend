import { FileText, FileWarning } from 'lucide-react';
import type { EvidenceRecord } from '@/types';
import { workingValues } from '@/domain/workflow';
import { DESIGN_PHRASE } from '@/data/seed';
import { cn } from '@/utils';

/** Mock document preview: renders text "extracted" from the source file. No real file is stored in the Alpha. */
export function DocumentPreview({ record, className, highlight }: { record: EvidenceRecord; className?: string; highlight?: string }) {
  const v = workingValues(record);
  const previewable = ['pdf', 'docx'].includes(record.fileType);
  const int = v.intervention.toLowerCase();
  const out = v.outcome.toLowerCase();
  const paras = [
    { h: 'Background', t: `Evidence on whether ${int} improve ${out} in ${v.country} remains limited, particularly for ${v.population.toLowerCase()}.` },
    { h: 'Methods', t: `We conducted ${DESIGN_PHRASE[v.studyDesign] ?? 'an evaluation'} examining the effect of ${int} on ${out} among ${v.population.toLowerCase()} in ${v.country}.` },
    { h: 'Results', t: '[Results text as extracted from the source document would appear here.]' },
    { h: 'Conclusions', t: '[Conclusions text as extracted from the source document would appear here.]' },
  ];
  const mark = (t: string) => {
    if (!highlight) return t;
    const i = t.toLowerCase().indexOf(highlight.toLowerCase());
    if (i < 0) return t;
    return (<>{t.slice(0, i)}<mark className="rounded bg-warn-soft px-0.5 text-ink">{t.slice(i, i + highlight.length)}</mark>{t.slice(i + highlight.length)}</>);
  };
  return (
    <div className={cn('flex min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-[#F7F8FA]', className)}>
      <div className="flex items-center gap-2 border-b border-line bg-white px-4 py-2.5 text-xs">
        <span className="rounded bg-bad-soft px-1.5 py-0.5 font-bold uppercase text-bad-ink">{record.fileType}</span>
        <span className="min-w-0 flex-1 truncate font-medium text-ink-2">{record.source === 'Upload' ? record.sourceRef : `OpenAlex ${record.sourceRef}`}</span>
        <span className="text-ink-3">Mock preview</span>
      </div>
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
        {previewable ? (
          <article className="mx-auto max-w-[620px] rounded-lg bg-white px-6 py-7 shadow-sm sm:px-9">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-ink-3"><FileText className="size-3.5" />{record.pubType}</div>
            <h3 className="mt-2 font-display text-lg font-medium leading-snug">{mark(v.title)}</h3>
            <p className="mt-1 text-sm text-ink-3">{v.authors || 'Authors not detected'}{v.year ? ` · ${v.year}` : ''}</p>
            <hr className="my-4 border-line-soft" />
            {paras.map((p) => (
              <section key={p.h} className="mb-4">
                <h4 className="font-sans text-xs font-bold uppercase tracking-wider text-ink-2">{p.h}</h4>
                <p className={cn('mt-1 text-sm leading-relaxed', p.t.startsWith('[') ? 'italic text-ink-3' : 'text-ink-2')}>{mark(p.t)}</p>
              </section>
            ))}
          </article>
        ) : (
          <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-ink-3">
            <FileWarning className="size-6" />
            Preview for .{record.fileType} files needs a processing integration that isn’t built yet.
          </div>
        )}
      </div>
    </div>
  );
}
