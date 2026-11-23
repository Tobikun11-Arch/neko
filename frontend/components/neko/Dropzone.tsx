'use client';

import {useEffect, useId, useMemo, useRef, useState} from 'react';
import {FileText, ImageUp, RotateCcw, X} from 'lucide-react';
import {cn} from '@/lib/utils';

type DropzoneProps = {
  label: string;
  hint?: string;
  /** e.g. ['image/jpeg', 'image/png'] */
  accept: string[];
  maxSizeMb?: number;
  value: File | null;
  onChange: (file: File | null) => void;
  /** photo already saved on the server, shown until a new file is picked */
  existingUrl?: string | null;
  /** 0–100 while uploading, null otherwise */
  progress?: number | null;
  disabled?: boolean;
};

const formatSize = (bytes: number) =>
  bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/**
 * Drag-and-drop (or click) file picker. The preview appears the moment a file is
 * chosen, type/size are checked before anything is sent, and a progress bar runs
 * over the preview while it uploads.
 */
export function Dropzone({
  label,
  hint,
  accept,
  maxSizeMb = 5,
  value,
  onChange,
  existingUrl,
  progress = null,
  disabled
}: DropzoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // instant local preview of the picked image (before anything is uploaded)
  const previewUrl = useMemo(
    () => (value && value.type.startsWith('image/') ? URL.createObjectURL(value) : null),
    [value]
  );
  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const pick = (file: File | undefined) => {
    if (!file) return;
    if (!accept.includes(file.type)) {
      setError(`That file type isn't allowed. Use ${accept.map(t => t.split('/')[1].toUpperCase()).join(', ')}.`);
      return;
    }
    if (file.size > maxSizeMb * 1024 * 1024) {
      setError(`That file is ${formatSize(file.size)}. The limit is ${maxSizeMb} MB.`);
      return;
    }
    setError(null);
    onChange(file);
  };

  const uploading = progress !== null;
  const shownImage = previewUrl ?? (value ? null : existingUrl ?? null);
  const isPdf = value?.type === 'application/pdf';

  return (
    <div className="space-y-1.5">
      <p className="text-[13px] font-medium text-ink">{label}</p>

      <div
        onDragEnter={e => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragOver={e => e.preventDefault()}
        onDragLeave={e => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false);
        }}
        onDrop={e => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) pick(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          'group relative overflow-hidden rounded-xl border-2 border-dashed transition-[border-color,background-color,transform] duration-200',
          dragging ? 'scale-[1.01] border-ember bg-cream' : 'border-ink/20 bg-white hover:border-ink/40',
          error && 'border-red-400'
        )}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept.join(',')}
          disabled={disabled || uploading}
          className="sr-only"
          onChange={e => {
            pick(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {shownImage || value ? (
          <div className="relative">
            {shownImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shownImage} alt="" className={cn('aspect-[4/3] w-full object-cover transition-opacity', uploading && 'opacity-70')} />
            ) : (
              <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 bg-cream text-ink-soft">
                <FileText size={36} />
                <span className="text-[13px]">{isPdf ? 'PDF document' : 'File'}</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-ink/10 bg-white px-3 py-2">
              <p className="min-w-0 truncate text-[13px]">
                {value ? (
                  <>
                    <span className="font-medium">{value.name}</span>
                    <span className="text-ink-soft"> · {formatSize(value.size)}</span>
                  </>
                ) : (
                  <span className="text-ink-soft">Current photo</span>
                )}
              </p>
              {!uploading ? (
                <div className="flex shrink-0 gap-1">
                  <label
                    htmlFor={inputId}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-semibold text-ember hover:bg-cream"
                  >
                    <RotateCcw size={13} /> Replace
                  </label>
                  {value ? (
                    <button
                      type="button"
                      onClick={() => onChange(null)}
                      aria-label="Remove file"
                      className="rounded-full p-1.5 text-ink-soft hover:bg-cream hover:text-ink"
                    >
                      <X size={14} />
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>

            {uploading ? (
              <div className="absolute inset-x-3 bottom-14 rounded-lg bg-paper/95 px-3 py-2 shadow-sm" role="status">
                <div className="flex justify-between text-[12px] font-semibold">
                  <span>{progress! < 100 ? 'Uploading' : 'Processing'}</span>
                  <span className="tabular-nums">{progress}%</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/10">
                  <div
                    className="neko-progress-active h-full rounded-full bg-ember transition-[width] duration-200"
                    style={{width: `${progress}%`}}
                  />
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <label
            htmlFor={inputId}
            className="flex cursor-pointer flex-col items-center justify-center gap-2 px-4 py-8 text-center"
          >
            <span
              className={cn(
                'flex size-11 items-center justify-center rounded-full bg-cream text-ember transition-transform duration-300',
                dragging ? '-translate-y-1.5 scale-110' : 'group-hover:-translate-y-0.5'
              )}
            >
              <ImageUp size={22} />
            </span>
            <span className="text-[14px]">
              <span className="font-semibold text-ember">Drop a file here</span> or click to choose
            </span>
            {hint ? <span className="text-[12px] text-ink-soft">{hint}</span> : null}
          </label>
        )}
      </div>

      {error ? (
        <p role="alert" className="text-[13px] text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
