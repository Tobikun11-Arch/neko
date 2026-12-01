'use client';

import {useState} from 'react';
import {Input} from '@/components/ui/input';
import {useShelterSummary} from '@/lib/hooks/shelter/useShelter';
import {downloadReport} from '@/lib/api/shelterApi';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {APPLICATION_LABELS, toDateInput} from '@/lib/neko/labels';
import type {ApplicationStatus} from '@/lib/api/shelterApi';
import {Field, NekoButton, Notice, PageHeader, Panel, fieldClass, SkeletonPage} from '@/components/admin/ui';
import {toast} from 'sonner';

const daysAgo = (n: number) => toDateInput(new Date(Date.now() - n * 24 * 60 * 60 * 1000));

type ReportKind = Parameters<typeof downloadReport>[0];

const DOWNLOADS: {kind: ReportKind; label: string; file: string; hint: string}[] = [
  {kind: 'adoptions', label: 'Adoptions (XML)', file: 'neko-adoptions.xml', hint: 'Animals adopted in the range, with their guardian'},
  {kind: 'vaccinations', label: 'Vaccinations (XML)', file: 'neko-vaccinations.xml', hint: 'Every vaccine given in the range'},
  {kind: 'schema-adoptions', label: 'adoptions.xsd', file: 'adoptions.xsd', hint: 'Schema that validates the adoptions file'},
  {kind: 'schema-vaccinations', label: 'vaccinations.xsd', file: 'vaccinations.xsd', hint: 'Schema that validates the vaccinations file'}
];

export function ReportsPanel() {
  const [from, setFrom] = useState(daysAgo(29));
  const [to, setTo] = useState(toDateInput(new Date()));
  const {data, isLoading, error} = useShelterSummary({from, to});
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<ReportKind | null>(null);

  const download = async (kind: ReportKind, file: string) => {
    setDownloadError(null);
    setDownloading(kind);
    try {
      const blob = await downloadReport(kind, {from, to});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${file}`);
    } catch (err) {
      setDownloadError(getFriendlyErrorMessage(err, 'Could not download the report.'));
    } finally {
      setDownloading(null);
    }
  };

  const rows: [string, number][] = data
    ? [
        ['Animals rescued', data.inRange.rescued],
        ['Animals adopted', data.inRange.adopted],
        ['Vaccinations given', data.inRange.vaccinations]
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" description="Pick a date range to see what happened, then export it as XML for partners like the city veterinary office." />

      <div className="flex flex-wrap items-end gap-4">
        <Field id="from" label="From">
          <Input id="from" type="date" className={fieldClass} value={from} max={to} onChange={e => setFrom(e.target.value)} />
        </Field>
        <Field id="to" label="To">
          <Input id="to" type="date" className={fieldClass} value={to} min={from} onChange={e => setTo(e.target.value)} />
        </Field>
      </div>

      {isLoading ? (
        <SkeletonPage />
      ) : error || !data ? (
        <Notice tone="error">{getFriendlyErrorMessage(error, 'Could not load the report.')}</Notice>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="In this range">
            <ul className="divide-y divide-ink/10">
              {rows.map(([label, n]) => (
                <li key={label} className="flex items-baseline justify-between px-5 py-3.5">
                  <span className="text-[15px]">{label}</span>
                  <span className={`text-[17px] font-medium tabular-nums ${n ? "text-ink" : "text-ink-muted"}`}>{n || "—"}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Right now">
            <ul className="divide-y divide-ink/10 text-[15px]">
              <li className="flex justify-between px-5 py-3">
                <span>In recovery</span>
                <span className="font-semibold tabular-nums">{data.animals.in_recovery}</span>
              </li>
              <li className="flex justify-between px-5 py-3">
                <span>Available for adoption</span>
                <span className="font-semibold tabular-nums">{data.animals.available}</span>
              </li>
              <li className="flex justify-between px-5 py-3">
                <span>Adopted (all time)</span>
                <span className="font-semibold tabular-nums">{data.animals.adopted}</span>
              </li>
              <li className="flex justify-between px-5 py-3">
                <span>Verified Pet Guardians</span>
                <span className="font-semibold tabular-nums">{data.guardians.verified}</span>
              </li>
              {(Object.entries(data.applications) as [ApplicationStatus, number][]).map(([s, n]) => (
                <li key={s} className="flex justify-between px-5 py-3">
                  <span>Applications · {APPLICATION_LABELS[s]}</span>
                  <span className="font-semibold tabular-nums">{n}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}

      <Panel title="Export">
        <ul className="divide-y divide-ink/10">
          {DOWNLOADS.map(d => (
            <li key={d.kind} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
              <div>
                <p className="text-[15px] font-semibold">{d.label}</p>
                <p className="text-[13px] text-ink-soft">{d.hint}</p>
              </div>
              <NekoButton size="sm" variant="secondary" onClick={() => download(d.kind, d.file)} loading={downloading === d.kind} disabled={downloading !== null}>
                Download
              </NekoButton>
            </li>
          ))}
        </ul>
        {downloadError ? (
          <div className="px-5 pb-4">
            <Notice tone="error">{downloadError}</Notice>
          </div>
        ) : null}
      </Panel>
    </div>
  );
}
