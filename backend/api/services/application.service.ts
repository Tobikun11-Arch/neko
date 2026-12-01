import mongoose from 'mongoose';
import {applicationRepository} from '../repositories/application.repository';
import {animalRepository} from '../repositories/animal.repository';
import {userRepository} from '../repositories/user.repository';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';
import {ApplyDto, ApplicationStepDto} from '../dtos/adoption.dto';
import {
  AdoptionApplicationDocument,
  ApplicationStatus,
  OPEN_STATUSES
} from '../models/AdoptionApplication.model';
import {auditService} from './audit.service';
import {notifyService} from './notify.service';
import {notificationService} from './notification.service';
import {toGuardianProfile} from './guardian.service';
import {toShelterAnimal} from './animal.service';

type Actor = {id: string; name: string; role: string};

/** Which statuses Adoption staff may move an application to, from each status */
const STAFF_TRANSITIONS: Partial<Record<ApplicationStatus, ApplicationStatus[]>> = {
  submitted: ['under_review', 'rejected'],
  under_review: ['interview_scheduled', 'recommended', 'rejected'],
  interview_scheduled: ['interview_scheduled', 'recommended', 'rejected']
};

/** Guardian-facing words for each staff step (the bell) */
const STEP_LABELS: Partial<Record<ApplicationStatus, string>> = {
  under_review: 'under review',
  interview_scheduled: 'interview scheduled',
  recommended: 'recommended for approval',
  rejected: 'not approved'
};

const WITHDRAWABLE: ApplicationStatus[] = ['submitted', 'under_review', 'interview_scheduled', 'recommended'];

const entry = (status: ApplicationStatus, note: string, byName: string) => ({
  status,
  note,
  byName,
  at: new Date()
});

async function loadApplication(id: string) {
  const app = await applicationRepository.findById(id);
  if (!app) throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Application not found');
  return app;
}

type LeanApplication = Pick<
  AdoptionApplicationDocument,
  | 'animalId' | 'guardianId' | 'reason' | 'experience' | 'livingSituation' | 'caretaker'
  | 'status' | 'statusNote' | 'interviewAt' | 'history' | 'createdAt' | 'updatedAt'
> & {_id: unknown};

function toApplication(a: LeanApplication) {
  return {
    id: String(a._id),
    animalId: String(a.animalId),
    guardianId: String(a.guardianId),
    reason: a.reason,
    experience: a.experience,
    livingSituation: a.livingSituation,
    caretaker: a.caretaker,
    status: a.status,
    statusNote: a.statusNote,
    interviewAt: a.interviewAt,
    history: a.history,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt
  };
}

/** Adds animal name/photo and guardian name to a list of applications */
async function withNames(apps: LeanApplication[]) {
  const animalIds = [...new Set(apps.map(a => String(a.animalId)))];
  const guardianIds = [...new Set(apps.map(a => String(a.guardianId)))];
  const [animals, guardians] = await Promise.all([
    Promise.all(animalIds.map(id => animalRepository.findById(id))),
    userRepository.findManyByIds(guardianIds)
  ]);
  const animalById = new Map(animals.filter(Boolean).map(a => [a!.id as string, a!]));
  const guardianById = new Map(guardians.map(g => [String(g._id), g]));

  return apps.map(a => {
    const animal = animalById.get(String(a.animalId));
    const guardian = guardianById.get(String(a.guardianId));
    return {
      ...toApplication(a),
      animal: animal
        ? {id: animal.id as string, name: animal.name, type: animal.type, photo: animal.photo, status: animal.status}
        : null,
      guardianName: guardian ? `${guardian.firstName} ${guardian.lastName}` : 'Unknown'
    };
  });
}

export const applicationService = {
  // ---------- Pet Guardian ----------

  async apply(guardianId: string, data: ApplyDto) {
    const guardian = await userRepository.findById(guardianId);
    if (!guardian) throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Account not found');
    if (guardian.verificationStatus !== 'verified') {
      throw new ApiError(
        403,
        ErrorCodes.NOT_VERIFIED_GUARDIAN,
        'Only verified Pet Guardians can apply. Upload your documents first.'
      );
    }

    const animal = await animalRepository.findById(data.animalId);
    if (!animal) throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Animal not found');
    if (animal.status !== 'available') {
      throw new ApiError(
        409,
        ErrorCodes.INVALID_STATE,
        animal.status === 'in_recovery'
          ? `${animal.name} is still recovering and can't be adopted yet`
          : `${animal.name} has already been adopted`
      );
    }

    if (await applicationRepository.findOpenFor(guardianId, data.animalId)) {
      throw new ApiError(409, ErrorCodes.ALREADY_APPLIED, `You already have an open application for ${animal.name}`);
    }

    const app = await applicationRepository.create({
      animalId: new mongoose.Types.ObjectId(data.animalId),
      guardianId: new mongoose.Types.ObjectId(guardianId),
      reason: data.reason,
      experience: data.experience,
      livingSituation: data.livingSituation,
      caretaker: data.caretaker,
      status: 'submitted',
      history: [entry('submitted', '', `${guardian.firstName} ${guardian.lastName}`)]
    });
    await notificationService.toShelter(['adoption'], {
      title: `New adoption application for ${animal.name}`,
      body: `From ${guardian.firstName} ${guardian.lastName}`,
      tab: 'applications',
      targetId: app.id as string
    });
    return toApplication(app);
  },

  async listMine(guardianId: string) {
    return withNames(await applicationRepository.list({guardianId}));
  },

  async withdraw(id: string, guardianId: string) {
    const app = await loadApplication(id);
    if (String(app.guardianId) !== guardianId) {
      throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Application not found');
    }
    if (!WITHDRAWABLE.includes(app.status)) {
      throw new ApiError(409, ErrorCodes.INVALID_STATE, 'This application can no longer be withdrawn');
    }
    const updated = await applicationRepository.setStatus(id, 'withdrawn', entry('withdrawn', 'Withdrawn by the guardian', 'Pet Guardian'));
    const animal = await animalRepository.findById(String(app.animalId));
    await notificationService.toShelter(['adoption'], {
      title: `An application for ${animal?.name ?? 'an animal'} was withdrawn`,
      tab: 'applications',
      targetId: id
    });
    return toApplication(updated!);
  },

  // ---------- Adoption staff / Admin ----------

  async list(status?: ApplicationStatus[]) {
    return withNames(await applicationRepository.list({status}));
  },

  async detail(id: string) {
    const app = await loadApplication(id);
    const [guardian, animal] = await Promise.all([
      userRepository.findById(String(app.guardianId)),
      animalRepository.findById(String(app.animalId))
    ]);
    return {
      application: toApplication(app),
      guardian: guardian ? toGuardianProfile(guardian) : null,
      animal: animal ? toShelterAnimal(animal) : null
    };
  },

  /** Staff review steps: under review → interview/visit → recommend (or reject) */
  async step(id: string, data: ApplicationStepDto, actor: Actor) {
    const app = await loadApplication(id);
    const allowed = STAFF_TRANSITIONS[app.status] ?? [];
    if (!allowed.includes(data.status)) {
      throw new ApiError(409, ErrorCodes.INVALID_STATE, `Can't move an application from ${app.status} to ${data.status}`);
    }

    await applicationRepository.setStatus(
      id,
      data.status,
      entry(data.status, data.note, actor.name),
      data.status === 'interview_scheduled' ? {interviewAt: data.interviewAt ?? null} : {}
    );

    const [guardian, animal] = await Promise.all([
      userRepository.findById(String(app.guardianId)),
      animalRepository.findById(String(app.animalId))
    ]);
    await auditService.record({
      actorId: actor.id,
      action: data.status === 'rejected' ? 'application.rejected' : 'application.status_changed',
      target: {id, label: `${guardian?.firstName ?? ''} ${guardian?.lastName ?? ''} for ${animal?.name ?? 'an animal'}`.trim()},
      details: {status: data.status, ...(data.note ? {note: data.note} : {})}
    });

    await notificationService.toGuardian(String(app.guardianId), {
      title: `Your application for ${animal?.name ?? 'an animal'}: ${STEP_LABELS[data.status] ?? data.status}`,
      body: data.note,
      tab: 'applications',
      targetId: id,
      actorId: actor.id
    });
    if (data.status === 'recommended') {
      await notificationService.toShelter(['admin'], {
        title: `Application for ${animal?.name ?? 'an animal'} needs your final decision`,
        body: `Recommended by ${actor.name}`,
        tab: 'applications',
        targetId: id,
        actorId: actor.id
      });
    }

    if (guardian && (data.status === 'interview_scheduled' || data.status === 'rejected')) {
      notifyService.guardian(
        guardian,
        data.status === 'rejected'
          ? `Update on your application for ${animal?.name}`
          : `Interview scheduled for ${animal?.name}`,
        data.status === 'rejected' ? 'Your application was not approved' : 'Your interview is scheduled',
        data.status === 'rejected'
          ? [`Reason: ${data.note}`]
          : [
              `We'd like to meet you about adopting ${animal?.name}.`,
              `When: ${data.interviewAt?.toLocaleString('en-PH', {dateStyle: 'full', timeStyle: 'short'})}`,
              ...(data.note ? [data.note] : [])
            ]
      );
    }

    return this.detail(id);
  },

  /** Final approval — Admin / Super Admin only, after Staff recommend */
  async decide(id: string, decision: 'approve' | 'reject', note: string, actor: Actor) {
    if (actor.role !== 'admin' && actor.role !== 'super_admin') {
      throw new ApiError(403, ErrorCodes.FORBIDDEN, 'Only an Admin can give the final decision');
    }
    const app = await loadApplication(id);
    if (app.status !== 'recommended') {
      throw new ApiError(409, ErrorCodes.INVALID_STATE, 'Only recommended applications can be decided');
    }
    const status: ApplicationStatus = decision === 'approve' ? 'approved' : 'rejected';
    await applicationRepository.setStatus(id, status, entry(status, note, actor.name), {
      decidedBy: new mongoose.Types.ObjectId(actor.id)
    });

    const [guardian, animal] = await Promise.all([
      userRepository.findById(String(app.guardianId)),
      animalRepository.findById(String(app.animalId))
    ]);
    await auditService.record({
      actorId: actor.id,
      action: decision === 'approve' ? 'application.approved' : 'application.rejected',
      target: {id, label: `${guardian?.firstName ?? ''} ${guardian?.lastName ?? ''} for ${animal?.name ?? 'an animal'}`.trim()},
      details: note ? {note} : null
    });

    await notificationService.toGuardian(String(app.guardianId), {
      title: decision === 'approve' ? `Approved! You can adopt ${animal?.name}` : `Your application for ${animal?.name} was not approved`,
      body: note,
      tab: 'applications',
      targetId: id,
      actorId: actor.id
    });
    await notificationService.toShelter(['adoption'], {
      title: `${animal?.name ?? 'An animal'}: application ${decision === 'approve' ? 'approved' : 'rejected'} by ${actor.name}`,
      tab: 'applications',
      targetId: id,
      actorId: actor.id
    });

    if (guardian) {
      notifyService.guardian(
        guardian,
        decision === 'approve'
          ? `Approved! You can adopt ${animal?.name}`
          : `Update on your application for ${animal?.name}`,
        decision === 'approve' ? `You're approved to adopt ${animal?.name}` : 'Your application was not approved',
        decision === 'approve'
          ? [
              'Visit the shelter in Bagtas, Tanza to sign the adoption agreement and bring your new family member home.',
              ...(note ? [note] : [])
            ]
          : [`Reason: ${note}`]
      );
    }

    return this.detail(id);
  },

  /** Handover done at the shelter: animal is adopted, other open applications close */
  async complete(id: string, actor: Actor) {
    const app = await loadApplication(id);
    if (app.status !== 'approved') {
      throw new ApiError(409, ErrorCodes.INVALID_STATE, 'Only approved applications can be completed');
    }
    const animal = await animalRepository.findById(String(app.animalId));
    if (!animal || animal.status !== 'available') {
      throw new ApiError(409, ErrorCodes.INVALID_STATE, 'This animal is not available any more');
    }

    await applicationRepository.setStatus(id, 'completed', entry('completed', 'Adoption agreement signed', actor.name));
    await animalRepository.update(String(app.animalId), {
      status: 'adopted',
      adoptedBy: app.guardianId,
      adoptedAt: new Date()
    });
    await applicationRepository.closeOthersForAnimal(
      String(app.animalId),
      id,
      entry('closed', `${animal.name} has been adopted by another family`, 'Neko')
    );

    const guardian = await userRepository.findById(String(app.guardianId));
    await auditService.record({
      actorId: actor.id,
      action: 'application.completed',
      target: {id, label: `${animal.name} adopted by ${guardian?.firstName ?? ''} ${guardian?.lastName ?? ''}`.trim()}
    });
    await notificationService.toGuardian(String(app.guardianId), {
      title: `Welcome home, ${animal.name}! The adoption is complete`,
      tab: 'applications',
      targetId: id,
      actorId: actor.id
    });

    return this.detail(id);
  },

  openStatuses: OPEN_STATUSES
};
