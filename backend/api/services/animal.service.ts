import mongoose from 'mongoose';
import {animalRepository, medicalRepository, AnimalFilters} from '../repositories/animal.repository';
import {applicationRepository} from '../repositories/application.repository';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';
import {CreateAnimalDto, MedicalRecordDto, UpdateAnimalDto} from '../dtos/animal.dto';
import {AnimalDocument} from '../models/Animal.model';
import {auditService} from './audit.service';
import {notificationService} from './notification.service';
import {storageService} from './storage.service';

type PhotoFile = {buffer: Buffer; mimetype: string; originalname: string};

type Actor = {id: string; name: string};
type LeanAnimal = Pick<
  AnimalDocument,
  | 'name' | 'type' | 'breed' | 'sex' | 'estimatedAge' | 'condition' | 'rescueStory'
  | 'rescueBarangay' | 'rescueAddress' | 'rescueLat' | 'rescueLng' | 'rescuedOn' | 'photo'
  | 'status' | 'clearedAt' | 'adoptedAt' | 'createdAt' | 'updatedAt'
> & {_id: unknown};

/** Shape sent to shelter dashboards */
export function toShelterAnimal(a: LeanAnimal) {
  return {
    id: String(a._id),
    name: a.name,
    type: a.type,
    breed: a.breed,
    sex: a.sex,
    estimatedAge: a.estimatedAge,
    condition: a.condition,
    rescueStory: a.rescueStory,
    rescueBarangay: a.rescueBarangay,
    rescueAddress: a.rescueAddress,
    rescueLat: a.rescueLat,
    rescueLng: a.rescueLng,
    rescuedOn: a.rescuedOn,
    photo: a.photo,
    status: a.status,
    clearedAt: a.clearedAt,
    adoptedAt: a.adoptedAt,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt
  };
}

/** Shape sent to the public site: no exact address */
function toPublicAnimal(a: LeanAnimal, vaccines: string[] = []) {
  return {
    id: String(a._id),
    name: a.name,
    type: a.type,
    breed: a.breed,
    sex: a.sex,
    estimatedAge: a.estimatedAge,
    rescueStory: a.rescueStory,
    rescueBarangay: a.rescueBarangay,
    rescueLat: a.rescueLat,
    rescueLng: a.rescueLng,
    rescuedOn: a.rescuedOn,
    photo: a.photo,
    status: a.status,
    vaccines
  };
}

async function loadAnimal(id: string) {
  const animal = await animalRepository.findById(id);
  if (!animal) throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Animal not found');
  return animal;
}

const labelOf = (a: {name: string; type: string}) => `${a.name} (${a.type})`;

export const animalService = {
  // ---------- shelter (Rescue / Veterinary / Admin) ----------

  async list(filters: AnimalFilters) {
    const animals = await animalRepository.list(filters);
    const records = await medicalRepository.listByAnimals(animals.map(a => String(a._id)));
    const vaccinated = new Set(
      records.filter(r => r.type === 'vaccination').map(r => String(r.animalId))
    );
    return animals.map(a => ({
      ...toShelterAnimal(a),
      vaccinated: vaccinated.has(String(a._id)),
      recordCount: records.filter(r => String(r.animalId) === String(a._id)).length
    }));
  },

  async detail(id: string) {
    const animal = await loadAnimal(id);
    const [records, openApplications] = await Promise.all([
      medicalRepository.listByAnimal(id),
      applicationRepository.countOpenForAnimal(id)
    ]);
    return {
      animal: toShelterAnimal(animal),
      medicalRecords: records.map(r => ({
        id: String(r._id),
        type: r.type,
        title: r.title,
        notes: r.notes,
        performedOn: r.performedOn,
        nextDueOn: r.nextDueOn,
        recordedByName: r.recordedByName
      })),
      openApplications
    };
  },

  async create(data: CreateAnimalDto, photoFile: PhotoFile | null, actor: Actor) {
    // stored only after validation passed (multer keeps it in memory until now)
    const photo = photoFile ? await storageService.savePhoto(photoFile) : null;
    const animal = await animalRepository.create({
      ...data,
      rescueLat: data.rescueLat ?? null,
      rescueLng: data.rescueLng ?? null,
      photo,
      status: 'in_recovery',
      createdBy: new mongoose.Types.ObjectId(actor.id)
    });
    await auditService.record({
      actorId: actor.id,
      action: 'animal.created',
      target: {id: animal.id as string, label: labelOf(animal)},
      details: {barangay: animal.rescueBarangay}
    });
    await notificationService.toShelter(['veterinary'], {
      title: `New rescue intake: ${labelOf(animal)}`,
      body: 'Needs a check-up',
      tab: 'animals',
      targetId: animal.id as string,
      actorId: actor.id
    });
    return toShelterAnimal(animal);
  },

  async update(id: string, data: UpdateAnimalDto, photoFile: PhotoFile | null, actor: Actor) {
    const before = await loadAnimal(id);
    const photo = photoFile ? await storageService.savePhoto(photoFile) : null;
    const updated = await animalRepository.update(id, {
      ...data,
      ...(photo ? {photo} : {})
    });
    if (!updated) throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Animal not found');
    if (photo) storageService.remove(before.photo); // the replaced photo
    await auditService.record({
      actorId: actor.id,
      action: 'animal.updated',
      target: {id, label: labelOf(updated)},
      details: {fields: Object.keys(data).concat(photo ? ['photo'] : [])}
    });
    return toShelterAnimal(updated);
  },

  async addMedicalRecord(id: string, data: MedicalRecordDto, actor: Actor) {
    const animal = await loadAnimal(id);
    if (animal.status === 'adopted' || animal.status === 'deceased') {
      throw new ApiError(409, ErrorCodes.INVALID_STATE, 'This animal is no longer in the shelter');
    }
    await medicalRepository.create({
      animalId: new mongoose.Types.ObjectId(id),
      type: data.type,
      title: data.title,
      notes: data.notes ?? '',
      performedOn: data.performedOn,
      nextDueOn: data.nextDueOn ?? null,
      recordedBy: new mongoose.Types.ObjectId(actor.id),
      recordedByName: actor.name
    });
    await auditService.record({
      actorId: actor.id,
      action: 'medical.recorded',
      target: {id, label: labelOf(animal)},
      details: {type: data.type, title: data.title}
    });
    return this.detail(id);
  },

  /** Vet clearance: the rule that controls who appears on the public site */
  async clear(id: string, actor: Actor) {
    const animal = await loadAnimal(id);
    if (animal.status !== 'in_recovery') {
      throw new ApiError(409, ErrorCodes.INVALID_STATE, 'Only animals in recovery can be cleared');
    }
    if ((await medicalRepository.countVaccinations(id)) === 0) {
      throw new ApiError(
        409,
        ErrorCodes.NEEDS_VACCINATION,
        'Record at least one vaccination before clearing for adoption'
      );
    }
    await animalRepository.update(id, {
      status: 'available',
      clearedAt: new Date(),
      clearedBy: new mongoose.Types.ObjectId(actor.id)
    });
    await auditService.record({
      actorId: actor.id,
      action: 'animal.cleared',
      target: {id, label: labelOf(animal)}
    });
    await notificationService.toShelter(['rescue'], {
      title: `${labelOf(animal)} was cleared for adoption`,
      tab: 'animals',
      targetId: id,
      actorId: actor.id
    });
    return this.detail(id);
  },

  /** Back to recovery, e.g. the animal got sick again. Blocked while applications are open. */
  async unclear(id: string, actor: Actor) {
    const animal = await loadAnimal(id);
    if (animal.status !== 'available') {
      throw new ApiError(409, ErrorCodes.INVALID_STATE, 'Only available animals can be moved back');
    }
    if ((await applicationRepository.countOpenForAnimal(id)) > 0) {
      throw new ApiError(
        409,
        ErrorCodes.INVALID_STATE,
        'This animal has open adoption applications. Resolve them first.'
      );
    }
    await animalRepository.update(id, {status: 'in_recovery', clearedAt: null, clearedBy: null});
    await auditService.record({
      actorId: actor.id,
      action: 'animal.uncleared',
      target: {id, label: labelOf(animal)}
    });
    return this.detail(id);
  },

  /** Final status: the animal passed away. Blocked while applications are open. */
  async markDeceased(id: string, actor: Actor) {
    const animal = await loadAnimal(id);
    if (animal.status === 'adopted' || animal.status === 'deceased') {
      throw new ApiError(409, ErrorCodes.INVALID_STATE, 'Only animals in the shelter can be marked deceased');
    }
    if ((await applicationRepository.countOpenForAnimal(id)) > 0) {
      throw new ApiError(
        409,
        ErrorCodes.INVALID_STATE,
        'This animal has open adoption applications. Resolve them first.'
      );
    }
    await animalRepository.update(id, {status: 'deceased', clearedAt: null, clearedBy: null});
    await auditService.record({
      actorId: actor.id,
      action: 'animal.deceased',
      target: {id, label: labelOf(animal)},
    });
    return this.detail(id);
  },

  // ---------- public site ----------

  async listPublic(filters: {type?: AnimalFilters['type']}) {
    const animals = await animalRepository.list({
      status: ['available', 'in_recovery'],
      type: filters.type,
      limit: 60
    });
    return animals.map(a => toPublicAnimal(a));
  },

  async publicDetail(id: string) {
    const animal = await loadAnimal(id);
    if (animal.status === 'deceased') throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Animal not found');
    if (animal.status === 'adopted') {
      throw new ApiError(404, ErrorCodes.NOT_FOUND, 'This animal has already found a home');
    }
    const records = await medicalRepository.listByAnimal(id);
    const vaccines = records.filter(r => r.type === 'vaccination').map(r => r.title);
    return toPublicAnimal(animal, [...new Set(vaccines)]);
  }
};
