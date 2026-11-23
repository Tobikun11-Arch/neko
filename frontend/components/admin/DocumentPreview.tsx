'use client';

import {useEffect, useState} from 'react';

/**
 * Shows a private document (valid ID, proof of income). The file is fetched with
 * the session cookie and displayed from a temporary blob URL, never a public link.
 */
export function DocumentPreview({
  label,
  fetcher
}: {
  label: string;
  fetcher: () => Promise<Blob>;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [type, setType] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;
    fetcher()
      .then(blob => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setType(blob.type);
        setUrl(objectUrl);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // fetch once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <figure className="overflow-hidden rounded-lg border border-ink/10 bg-cream">
      <div className="flex h-56 items-center justify-center">
        {failed ? (
          <p className="text-[14px] text-ink-soft">Could not load this file.</p>
        ) : !url ? (
          <div role="status" aria-label="Loading document" className="neko-skeleton h-full w-full" />
        ) : type === 'application/pdf' ? (
          <a href={url} target="_blank" rel="noreferrer" className="text-[14px] font-medium text-ink underline decoration-ink/25 underline-offset-4 hover:decoration-ink">
            Open PDF
          </a>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={label} className="h-full w-full object-contain" />
        )}
      </div>
      <figcaption className="flex items-center justify-between border-t border-ink/10 bg-white px-3 py-2 text-[13px]">
        <span>{label}</span>
        {url ? (
          <a href={url} target="_blank" rel="noreferrer" className="font-medium text-ink underline decoration-ink/25 underline-offset-4 hover:decoration-ink">
            Open full size
          </a>
        ) : null}
      </figcaption>
    </figure>
  );
}
