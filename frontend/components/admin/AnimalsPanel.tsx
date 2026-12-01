'use client';

import {useState} from 'react';
import Link from 'next/link';
import {useRouter, useSearchParams} from 'next/navigation';
import {toast} from 'sonner';
import {Dropzone} from '@/components/neko/Dropzone';
import {Input} from '@/components/ui/input';
import {Textarea} from '@/components/ui/textarea';
import {useMeQuery} from '@/lib/hooks/auth/useMeQuery';
import {confirmDialog} from '@/components/neko/ConfirmDialog';
import {useAnimalAction, useSaveAnimal, useShelterAnimal, useShelterAnimals} from '@/lib/hooks/shelter/useShelter';
import type {AnimalStatus, AnimalType, MedicalType, Sex, ShelterAnimal} from '@/lib/api/shelterApi';
import {canUse} from '@/lib/auth/permissions';
import {getFriendlyErrorMessage} from '@/lib/api/getFriendlyErrorMessage';
import {
  ANIMAL_STATUS_LABELS,
  MEDICAL_LABELS,
  SEX_LABELS,
  assetUrl,
  formatDate,
  toDateInput
} from '@/lib/neko/labels';
import {SimpleSelect} from '@/components/admin/SimpleSelect';
import {LocationPicker} from '@/components/admin/LocationPicker';
import {BackLink, DetailList, Field, FilterChips, NekoButton, Notice, PageHeader, Panel, StatusDot, fieldClass, textareaClass, SkeletonRows, SkeletonPage} from '@/components/admin/ui';

const BASE = '/admin/dashboard?tab=animals';

const statusTone = (s: AnimalStatus) => (s === 'available' ? 'ok' : s === 'in_recovery' ? 'warn' : 'off');

export function AnimalsPanel() {
  const params = useSearchParams();
  const id = params.get('id');
  const mode = params.get('mode');
  if (mode === 'new') return <AnimalForm />;
  if (id && mode === 'edit') return <EditAnimal id={id} />;
  if (id) return <AnimalDetailView id={id} />;
  return <AnimalList />;
}

// ---------------------------------------------------------------- list

function AnimalList() {
  const {data: me} = useMeQuery();
  const [status, setStatus] = useState<AnimalStatus | 'all'>('all');
  const [type, setType] = useState<AnimalType | 'all'>('all');
  const [q, setQ] = useState('');
  const {data: animals, isLoading, error} = useShelterAnimals({
    status: status === 'all' ? undefined : status,
    type: type === 'all' ? undefined : type,
    q: q.trim() || undefined
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Animals"
        description="Every animal Neko has rescued. Rescue registers them, the Vet clears them for adoption."
        actions={
          canUse(me?.user, 'rescue') ? (
            <Link
              href={`${BASE}&mode=new`}
              className="inline-flex h-10 items-center rounded-full bg-ember px-5 text-[14px] font-semibold text-white hover:bg-ink"
            >
              Register animal
            </Link>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center gap-4">
        <FilterChips
          label="Status"
          value={status}
          onChange={setStatus}
          options={[
            {value: 'all', label: 'All'},
            {value: 'in_recovery', label: 'In recovery'},
            {value: 'available', label: 'Available'},
            {value: 'adopted', label: 'Adopted'},
            {value: 'deceased', label: 'Deceased'}
          ]}
        />
        <FilterChips
          label="Type"
          value={type}
          onChange={setType}
          options={[
            {value: 'all', label: 'Cats & dogs'},
            {value: 'cat', label: 'Cats'},
            {value: 'dog', label: 'Dogs'}
          ]}
        />
        <Input
          type="search"
          aria-label="Search animals"
          placeholder="Search name, breed or barangay"
          value={q}
          onChange={e => setQ(e.target.value)}
          className={`${fieldClass} w-full sm:w-72`}
        />
      </div>

      <Panel>
        {isLoading ? (
          <SkeletonRows media={true} />
        ) : error ? (
          <div className="p-5">
            <Notice tone="error">{getFriendlyErrorMessage(error, 'Could not load animals.')}</Notice>
          </div>
        ) : !animals?.length ? (
          <p className="px-5 py-6 text-[15px] text-ink-soft">No animals match.</p>
        ) : (
          <ul className="divide-y divide-ink/10">
            {animals.map(a => (
              <li key={a.id} data-highlight={a.id}>
                <Link
                  href={`${BASE}&id=${a.id}`}
                  className="grid grid-cols-[3.5rem_1fr] items-center gap-4 px-5 py-3 hover:bg-cream/50 sm:grid-cols-[3.5rem_1.2fr_1fr_auto]"
                >
                  <Thumb animal={a} />
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold">{a.name}</p>
                    <p className="truncate text-[13px] text-ink-soft">
                      {a.type === 'cat' ? 'Cat' : 'Dog'} · {SEX_LABELS[a.sex]} · {a.estimatedAge || 'age unknown'}
                    </p>
                  </div>
                  <p className="hidden text-[14px] text-ink-soft sm:block">
                    Brgy. {a.rescueBarangay} · {formatDate(a.rescuedOn)}
                  </p>
                  <div className="col-span-2 flex flex-wrap items-center gap-3 sm:col-span-1 sm:justify-end">
                    {a.status === 'in_recovery' ? (
                      <span className="text-[13px] text-ink-soft">
                        {a.vaccinated ? 'Vaccinated' : 'Not vaccinated yet'}
                      </span>
                    ) : null}
                    <StatusDot tone={statusTone(a.status)}>{ANIMAL_STATUS_LABELS[a.status]}</StatusDot>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function Thumb({animal}: {animal: Pick<ShelterAnimal, 'photo' | 'name'>}) {
  const src = assetUrl(animal.photo);
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={animal.name} className="size-14 rounded-lg object-cover" />
  ) : (
    <div aria-hidden="true" className="flex size-14 items-center justify-center rounded-lg bg-cream text-[12px] text-ink-soft">
      No photo
    </div>
  );
}

// ---------------------------------------------------------------- detail

function AnimalDetailView({id}: {id: string}) {
  const {data: me} = useMeQuery();
  const {data, isLoading, error} = useShelterAnimal(id);
  const action = useAnimalAction();
  const [actionError, setActionError] = useState<string | null>(null);
  const canVet = canUse(me?.user, 'veterinary');

  if (isLoading) return <SkeletonPage />;
  if (error || !data) return <Notice tone="error">{getFriendlyErrorMessage(error, 'Animal not found.')}</Notice>;

  const {animal, medicalRecords, openApplications} = data;
  const photo = assetUrl(animal.photo);
  const vaccinated = medicalRecords.some(r => r.type === 'vaccination');
  const inShelter = animal.status === 'in_recovery' || animal.status === 'available';

  const run = (kind: 'clear' | 'unclear') => {
    setActionError(null);
    action.mutate(
      {kind, id},
      {
        onSuccess: () =>
          toast.success(kind === 'clear' ? `${animal.name} is cleared for adoption` : `${animal.name} moved back to recovery`, {
            description: kind === 'clear' ? 'They now appear on the public site as Available.' : undefined
          }),
        onError: err => setActionError(getFriendlyErrorMessage(err, 'Could not update the animal.'))
      }
    );
  };

  const busyKind = action.isPending ? action.variables?.kind : undefined;

  const markDeceased = async () => {
    const ok = await confirmDialog({
      title: `Mark ${animal.name} as deceased?`,
      description: `${animal.name} will be removed from the public site and can no longer be edited or adopted. This cannot be undone.`,
      confirmLabel: 'Mark as deceased',
      tone: 'danger'
    });
    if (!ok) return;
    action.mutate(
      {kind: 'deceased', id},
      {
        onSuccess: () => toast.success(`${animal.name} is marked as deceased`),
        onError: err => toast.error(getFriendlyErrorMessage(err, 'Could not update the animal.'))
      }
    );
  };

  return (
    <div className="space-y-6">
      <BackLink href={BASE}>All animals</BackLink>
      <PageHeader
        title={animal.name}
        description={
          <StatusDot tone={statusTone(animal.status)}>
            {ANIMAL_STATUS_LABELS[animal.status]}
            {animal.status === 'available' && animal.clearedAt ? ` · cleared ${formatDate(animal.clearedAt)}` : ''}
            {animal.status === 'adopted' && animal.adoptedAt ? ` · ${formatDate(animal.adoptedAt)}` : ''}
          </StatusDot>
        }
        actions={
          inShelter && (canUse(me?.user, 'rescue') || canVet) ? (
            <div className="flex flex-wrap gap-3">
              {canUse(me?.user, 'rescue') ? (
                <Link
                  href={`${BASE}&id=${id}&mode=edit`}
                  className="inline-flex h-10 items-center rounded-full border border-ink/20 bg-white px-5 text-[14px] font-semibold hover:border-ink/50"
                >
                  Edit details
                </Link>
              ) : null}
              <NekoButton variant="ghost" onClick={markDeceased} loading={busyKind === 'deceased'} disabled={action.isPending}>
                Mark as deceased
              </NekoButton>
            </div>
          ) : null
        }
      />

      {canVet && inShelter ? (
        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            {animal.status === 'in_recovery' ? (
              <>
                <p className="text-[15px]">
                  {vaccinated
                    ? `${animal.name} has a vaccination on record and can be cleared for adoption.`
                    : `Record at least one vaccination before clearing ${animal.name} for adoption.`}
                </p>
                <NekoButton onClick={() => run('clear')} loading={busyKind === 'clear'} disabled={!vaccinated || action.isPending}>
                  Clear for adoption
                </NekoButton>
              </>
            ) : (
              <>
                <p className="text-[15px]">
                  {animal.name} is listed on the public site.
                  {openApplications ? ` ${openApplications} open application(s).` : ''}
                </p>
                <NekoButton variant="secondary" onClick={() => run('unclear')} loading={busyKind === 'unclear'} disabled={action.isPending}>
                  Move back to recovery
                </NekoButton>
              </>
            )}
          </div>
          {actionError ? (
            <div className="px-5 pb-4">
              <Notice tone="error">{actionError}</Notice>
            </div>
          ) : null}
        </Panel>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
        <div className="space-y-6">
          <Panel>
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt={animal.name} className="aspect-[4/3] w-full rounded-t-xl object-cover" />
            ) : (
              <div className="flex aspect-[4/3] items-center justify-center rounded-t-xl bg-cream text-[14px] text-ink-soft">
                No photo yet
              </div>
            )}
            <DetailList
              rows={[
                {label: 'Type', value: animal.type === 'cat' ? 'Cat' : 'Dog'},
                {label: 'Breed', value: animal.breed},
                {label: 'Sex', value: SEX_LABELS[animal.sex]},
                {label: 'Age', value: animal.estimatedAge},
                {label: 'Condition', value: animal.condition},
                {label: 'Rescued', value: `${formatDate(animal.rescuedOn)} · Brgy. ${animal.rescueBarangay}`},
                {label: 'Exact spot', value: animal.rescueAddress},
                {
                  label: 'Map pin',
                  value:
                    animal.rescueLat !== null && animal.rescueLng !== null ? (
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${animal.rescueLat}&mlon=${animal.rescueLng}#map=17/${animal.rescueLat}/${animal.rescueLng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-ink underline decoration-ink/25 underline-offset-4 hover:decoration-ink"
                      >
                        {animal.rescueLat}, {animal.rescueLng}
                      </a>
                    ) : null
                },
                {label: 'Rescue story', value: animal.rescueStory}
              ]}
            />
          </Panel>
        </div>

        <MedicalPanel id={id} records={medicalRecords} canEdit={canVet && inShelter} />
      </div>
    </div>
  );
}

function MedicalPanel({
  id,
  records,
  canEdit
}: {
  id: string;
  records: {id: string; type: MedicalType; title: string; notes: string; performedOn: string; nextDueOn: string | null; recordedByName: string}[];
  canEdit: boolean;
}) {
  const action = useAnimalAction();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<MedicalType>('vaccination');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [performedOn, setPerformedOn] = useState(toDateInput(new Date()));
  const [nextDueOn, setNextDueOn] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    action.mutate(
      {kind: 'medical', id, data: {type, title, notes, performedOn, nextDueOn: nextDueOn || undefined}},
      {
        onSuccess: () => {
          toast.success(`${MEDICAL_LABELS[type]} recorded`, {description: title});
          setTitle('');
          setNotes('');
          setNextDueOn('');
          setOpen(false);
        },
        onError: err => setError(getFriendlyErrorMessage(err, 'Could not save the record.'))
      }
    );
  };

  return (
    <Panel
      title={`Medical history · ${records.length}`}
      action={
        canEdit && !open ? (
          <NekoButton size="sm" onClick={() => setOpen(true)}>
            Add record
          </NekoButton>
        ) : null
      }
    >
      {open ? (
        <form onSubmit={submit} className="space-y-4 border-b border-ink/10 bg-cream/40 px-5 py-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type">
              <SimpleSelect
                label="Record type"
                value={type}
                onChange={setType}
                options={(Object.keys(MEDICAL_LABELS) as MedicalType[]).map(v => ({value: v, label: MEDICAL_LABELS[v]}))}
              />
            </Field>
            <Field id="medTitle" label={type === 'vaccination' ? 'Vaccine' : 'What was done'}>
              <Input
                id="medTitle"
                className={fieldClass}
                placeholder={type === 'vaccination' ? 'Anti-rabies, 5-in-1, 4-in-1…' : 'e.g. Leg wound cleaned'}
                value={title}
                onChange={e => setTitle(e.target.value)}
                required
              />
            </Field>
            <Field id="medDate" label="Date">
              <Input id="medDate" type="date" className={fieldClass} value={performedOn} onChange={e => setPerformedOn(e.target.value)} required />
            </Field>
            <Field id="medNext" label="Next dose / follow-up (optional)">
              <Input id="medNext" type="date" className={fieldClass} value={nextDueOn} onChange={e => setNextDueOn(e.target.value)} />
            </Field>
          </div>
          <Field id="medNotes" label="Notes (optional)">
            <Textarea id="medNotes" className={textareaClass} value={notes} onChange={e => setNotes(e.target.value)} />
          </Field>
          {error ? <Notice tone="error">{error}</Notice> : null}
          <div className="flex gap-3">
            <NekoButton type="submit" loading={action.isPending}>
              Save record
            </NekoButton>
            <NekoButton type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </NekoButton>
          </div>
        </form>
      ) : null}

      {records.length === 0 ? (
        <p className="px-5 py-6 text-[15px] text-ink-soft">No check-ups or vaccinations recorded yet.</p>
      ) : (
        <ul className="divide-y divide-ink/10">
          {records.map(r => (
            <li key={r.id} className="px-5 py-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-[15px]">
                  <span className="font-semibold">{r.title}</span>{' '}
                  <span className="text-ink-soft">· {MEDICAL_LABELS[r.type]}</span>
                </p>
                <p className="text-[13px] text-ink-soft">{formatDate(r.performedOn)}</p>
              </div>
              {r.notes ? <p className="mt-1 text-[14px] text-ink-soft">{r.notes}</p> : null}
              <p className="mt-1 text-[13px] text-ink-soft">
                By {r.recordedByName}
                {r.nextDueOn ? ` · next due ${formatDate(r.nextDueOn)}` : ''}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

// ---------------------------------------------------------------- form

function EditAnimal({id}: {id: string}) {
  const {data, isLoading} = useShelterAnimal(id);
  if (isLoading || !data) return <SkeletonPage />;
  return <AnimalForm animal={data.animal} />;
}

function AnimalForm({animal}: {animal?: ShelterAnimal}) {
  const save = useSaveAnimal();
  const [type, setType] = useState<AnimalType>(animal?.type ?? 'cat');
  const [sex, setSex] = useState<Sex>(animal?.sex ?? 'unknown');
  const router = useRouter();
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lat, setLat] = useState(animal?.rescueLat?.toString() ?? '');
  const [lng, setLng] = useState(animal?.rescueLng?.toString() ?? '');
  const toCoord = (v: string) => (v.trim() === '' || !Number.isFinite(+v) ? null : +v);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    form.set('type', type);
    form.set('sex', sex);
    if (photoFile) form.set('photo', photoFile);
    if (photoFile) setProgress(0);
    save.mutate(
      {id: animal?.id, form, onProgress: photoFile ? setProgress : undefined},
      {
        onSuccess: saved => {
          toast.success(animal ? 'Changes saved' : `${saved.name} is registered`, {
            description: animal ? undefined : 'Now In recovery. The Veterinary team can see them.'
          });
          router.push(`${BASE}&id=${saved.id}`);
        },
        onError: err => setError(getFriendlyErrorMessage(err, 'Could not save the animal.')),
        onSettled: () => setProgress(null)
      }
    );
  };

  return (
    <div className="space-y-6">
      <BackLink href={animal ? `${BASE}&id=${animal.id}` : BASE}>{animal ? animal.name : 'All animals'}</BackLink>
      <PageHeader
        title={animal ? `Edit ${animal.name}` : 'Register a rescued animal'}
        description={animal ? undefined : 'New animals start as In recovery until the Vet clears them.'}
      />

      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Details">
          <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
            <Field id="name" label="Name">
              <Input id="name" name="name" className={fieldClass} defaultValue={animal?.name} required />
            </Field>
            <Field label="Type">
              <SimpleSelect label="Type" value={type} onChange={setType} options={[{value: 'cat', label: 'Cat'}, {value: 'dog', label: 'Dog'}]} />
            </Field>
            <Field id="breed" label="Breed">
              <Input id="breed" name="breed" className={fieldClass} placeholder="Aspin / Puspin" defaultValue={animal?.breed} />
            </Field>
            <Field label="Sex">
              <SimpleSelect
                label="Sex"
                value={sex}
                onChange={setSex}
                options={(['female', 'male', 'unknown'] as Sex[]).map(v => ({value: v, label: SEX_LABELS[v]}))}
              />
            </Field>
            <Field id="estimatedAge" label="Estimated age">
              <Input id="estimatedAge" name="estimatedAge" className={fieldClass} placeholder="e.g. 2 yrs, 4 mos" defaultValue={animal?.estimatedAge} />
            </Field>
            <Field id="rescuedOn" label="Rescued on">
              <Input
                id="rescuedOn"
                name="rescuedOn"
                type="date"
                className={fieldClass}
                defaultValue={toDateInput(animal?.rescuedOn ?? new Date())}
                required
              />
            </Field>
            <div className="sm:col-span-2">
              <Field id="condition" label="Condition when rescued">
                <Textarea id="condition" name="condition" className={textareaClass} defaultValue={animal?.condition} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field id="rescueStory" label="Rescue story (shown on the public site)">
                <Textarea id="rescueStory" name="rescueStory" className={textareaClass} defaultValue={animal?.rescueStory} />
              </Field>
            </div>
          </div>
        </Panel>

        <div className="space-y-6">
          <Panel title="Photo">
            <div className="px-5 py-5">
              <Dropzone
                label="Animal photo"
                hint="JPG, PNG or WEBP · up to 5 MB"
                accept={['image/jpeg', 'image/png', 'image/webp']}
                value={photoFile}
                onChange={setPhotoFile}
                existingUrl={assetUrl(animal?.photo)}
                progress={progress}
              />
            </div>
          </Panel>

          <Panel title="Where they were found">
            <div className="grid gap-4 px-5 py-5">
              <Field id="rescueBarangay" label="Barangay">
                <Input id="rescueBarangay" name="rescueBarangay" className={fieldClass} placeholder="Bagtas" defaultValue={animal?.rescueBarangay} required />
              </Field>
              <Field id="rescueAddress" label="Exact spot (staff only)">
                <Input id="rescueAddress" name="rescueAddress" className={fieldClass} placeholder="Near the public market" defaultValue={animal?.rescueAddress} />
              </Field>
              <div className="grid gap-2">
                <p className="text-[14px] font-medium text-ink">Pin on the map</p>
                <LocationPicker
                  lat={toCoord(lat)}
                  lng={toCoord(lng)}
                  onPick={(la, ln) => {
                    setLat(String(la));
                    setLng(String(ln));
                  }}
                />
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    className="text-[13px] font-semibold text-ember underline-offset-2 hover:underline"
                    onClick={() => {
                      if (!navigator.geolocation) return toast.error('Location is not available in this browser.');
                      navigator.geolocation.getCurrentPosition(
                        ({coords}) => {
                          setLat(coords.latitude.toFixed(6));
                          setLng(coords.longitude.toFixed(6));
                        },
                        () => toast.error('Could not get your location. Allow location access and try again.'),
                        {enableHighAccuracy: true, timeout: 10000}
                      );
                    }}
                  >
                    Use my current location
                  </button>
                  {lat || lng ? (
                    <button
                      type="button"
                      className="text-[13px] text-ink-soft underline-offset-2 hover:underline"
                      onClick={() => {
                        setLat('');
                        setLng('');
                      }}
                    >
                      Clear pin
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field id="rescueLat" label="Latitude">
                  <Input id="rescueLat" name="rescueLat" inputMode="decimal" className={fieldClass} placeholder="14.3944" value={lat} onChange={e => setLat(e.target.value)} />
                </Field>
                <Field id="rescueLng" label="Longitude">
                  <Input id="rescueLng" name="rescueLng" inputMode="decimal" className={fieldClass} placeholder="120.8531" value={lng} onChange={e => setLng(e.target.value)} />
                </Field>
              </div>
              <p className="text-[13px] text-ink-soft">Optional. Tap the map where they were found. Used for the rescue map.</p>
            </div>
          </Panel>

          {error ? <Notice tone="error">{error}</Notice> : null}
          <NekoButton type="submit" loading={save.isPending} className="w-full">
            {animal ? 'Save changes' : 'Register animal'}
          </NekoButton>
        </div>
      </form>
    </div>
  );
}
