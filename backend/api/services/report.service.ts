import {animalRepository, medicalRepository} from '../repositories/animal.repository';
import {applicationRepository} from '../repositories/application.repository';
import {userRepository} from '../repositories/user.repository';

/** Escape text for XML element content */
const x = (v: unknown) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const isoDate = (d: Date | null | undefined) => (d ? new Date(d).toISOString().slice(0, 10) : '');

type FollowUpRecord = {animalId: unknown; type: string; performedOn: Date; createdAt: Date};
const EARLY_DOSE = 7 * 24 * 60 * 60 * 1000;

/**
 * A follow-up is done once a later record of the same kind was given for that animal
 * close to (at most 7 days before) the due date. An unrelated vaccine given in between,
 * e.g. anti-rabies before a 5-in-1 booster, does not close it.
 */
export function openFollowUps<T extends FollowUpRecord & {nextDueOn: Date | null}>(due: T[], all: FollowUpRecord[]) {
  const later = (a: FollowUpRecord, b: FollowUpRecord) =>
    +a.performedOn > +b.performedOn || (+a.performedOn === +b.performedOn && +a.createdAt > +b.createdAt);
  return due.filter(
    d =>
      !all.some(
        r =>
          String(r.animalId) === String(d.animalId) &&
          r.type === d.type &&
          later(r, d) &&
          +r.performedOn >= +d.nextDueOn! - EARLY_DOSE
      )
  );
}

/** Default range: the last 30 days */
export function parseRange(fromRaw?: string, toRaw?: string) {
  const to = toRaw ? new Date(`${toRaw}T23:59:59.999`) : new Date();
  const from = fromRaw
    ? new Date(`${fromRaw}T00:00:00`)
    : new Date(to.getTime() - 29 * 24 * 60 * 60 * 1000);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
    return null;
  }
  return {from, to};
}

export const reportService = {
  /** Numbers for Admin reports and the Admin/Staff overviews */
  async summary(range: {from: Date; to: Date}) {
    const [animals, applications, verification, rescued, adopted, vaccinations] = await Promise.all([
      animalRepository.countByStatus(),
      applicationRepository.countByStatus(),
      userRepository.countByVerification(),
      animalRepository.countRescued(range.from, range.to),
      animalRepository.listAdopted(range.from, range.to),
      medicalRepository.listVaccinationsBetween(range.from, range.to)
    ]);

    return {
      range: {from: isoDate(range.from), to: isoDate(range.to)},
      inRange: {rescued, adopted: adopted.length, vaccinations: vaccinations.length},
      animals: {
        in_recovery: animals.in_recovery ?? 0,
        available: animals.available ?? 0,
        adopted: animals.adopted ?? 0
      },
      applications,
      guardians: {
        pending: verification.pending ?? 0,
        verified: verification.verified ?? 0,
        rejected: verification.rejected ?? 0
      }
    };
  },

  /** Adoptions in a date range, as XML (validated by api/xml/adoptions.xsd) */
  async adoptionsXml(range: {from: Date; to: Date}) {
    const animals = await animalRepository.listAdopted(range.from, range.to);
    const guardians = await userRepository.findManyByIds(
      animals.map(a => String(a.adoptedBy)).filter(Boolean)
    );
    const byId = new Map(guardians.map(g => [String(g._id), g]));

    const rows = animals
      .map(a => {
        const g = a.adoptedBy ? byId.get(String(a.adoptedBy)) : undefined;
        return `  <adoption id="${x(a._id)}">
    <animal>
      <name>${x(a.name)}</name>
      <type>${x(a.type)}</type>
      <breed>${x(a.breed)}</breed>
      <rescueBarangay>${x(a.rescueBarangay)}</rescueBarangay>
      <rescuedOn>${isoDate(a.rescuedOn)}</rescuedOn>
    </animal>
    <guardian>
      <name>${x(g ? `${g.firstName} ${g.lastName}` : 'Unknown')}</name>
      <email>${x(g?.email)}</email>
    </guardian>
    <adoptedOn>${isoDate(a.adoptedAt)}</adoptedOn>
  </adoption>`;
      })
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<adoptions xmlns="https://neko.example/schema/adoptions" from="${isoDate(range.from)}" to="${isoDate(range.to)}" count="${animals.length}">
${rows}
</adoptions>
`;
  },

  /** Vaccinations in a date range, as XML (validated by api/xml/vaccinations.xsd) */
  async vaccinationsXml(range: {from: Date; to: Date}) {
    const records = await medicalRepository.listVaccinationsBetween(range.from, range.to);
    const animals = await Promise.all(
      [...new Set(records.map(r => String(r.animalId)))].map(id => animalRepository.findById(id))
    );
    const byId = new Map(animals.filter(Boolean).map(a => [a!.id as string, a!]));

    const rows = records
      .map(r => {
        const a = byId.get(String(r.animalId));
        return `  <vaccination id="${x(r._id)}">
    <animal type="${x(a?.type)}">${x(a?.name ?? 'Unknown')}</animal>
    <vaccine>${x(r.title)}</vaccine>
    <givenOn>${isoDate(r.performedOn)}</givenOn>
    <nextDueOn>${isoDate(r.nextDueOn)}</nextDueOn>
    <recordedBy>${x(r.recordedByName)}</recordedBy>
  </vaccination>`;
      })
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<vaccinations xmlns="https://neko.example/schema/vaccinations" from="${isoDate(range.from)}" to="${isoDate(range.to)}" count="${records.length}">
${rows}
</vaccinations>
`;
  },

  /** Follow-ups (next doses) due within the next N days, newest record per animal+title */
  /** Open follow-ups due within `days` (overdue ones included), oldest due first */
  async upcomingFollowUps(days: number) {
    const until = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    const due = await medicalRepository.listDueBy(until);
    const ids = [...new Set(due.map(r => String(r.animalId)))];
    const [animals, records] = await Promise.all([
      Promise.all(ids.map(id => animalRepository.findById(id))),
      medicalRepository.listByAnimals(ids)
    ]);
    const byId = new Map(animals.filter(Boolean).map(a => [a!.id as string, a!]));
    return openFollowUps(due, records)
      .filter(r => byId.get(String(r.animalId))?.status !== 'adopted')
      .map(r => ({
        id: String(r._id),
        animalId: String(r.animalId),
        animalName: byId.get(String(r.animalId))?.name ?? 'Unknown',
        title: r.title,
        type: r.type,
        nextDueOn: r.nextDueOn
      }));
  }
};
