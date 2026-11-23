import path from 'path';
import mongoose from 'mongoose';
import {userRepository} from '../repositories/user.repository';
import {applicationRepository} from '../repositories/application.repository';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';
import {GuardianProfileDto} from '../dtos/adoption.dto';
import {StoredFile, UserDocument, VerificationStatus} from '../models/User.model';
import {PRIVATE_DOC_DIR} from '../middleware/upload';
import {auditService} from './audit.service';
import {notifyService} from './notify.service';

type Actor = {id: string; name: string};
export type DocumentKind = 'id' | 'income';

async function loadGuardian(id: string) {
  const user = mongoose.isValidObjectId(id) ? await userRepository.findById(id) : null;
  if (!user) throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Pet Guardian not found');
  return user;
}

const isProfileComplete = (u: UserDocument) => !!(u.phone && u.address && u.livingSpace);

export function toGuardianProfile(u: UserDocument) {
  return {
    id: u.id as string,
    firstName: u.firstName,
    lastName: u.lastName,
    email: u.email,
    phone: u.phone ?? '',
    address: u.address ?? '',
    livingSpace: u.livingSpace ?? null,
    hasOtherPets: u.hasOtherPets ?? false,
    hasChildren: u.hasChildren ?? false,
    householdNotes: u.householdNotes ?? '',
    profileComplete: isProfileComplete(u),
    verificationStatus: (u.verificationStatus ?? 'not_submitted') as VerificationStatus,
    verificationNote: u.verificationNote ?? '',
    verificationSubmittedAt: u.verificationSubmittedAt ?? null,
    verifiedAt: u.verifiedAt ?? null,
    documents: {
      id: u.idDocument ? {name: u.idDocument.originalName, type: u.idDocument.mimeType} : null,
      income: u.incomeDocument ? {name: u.incomeDocument.originalName, type: u.incomeDocument.mimeType} : null
    }
  };
}

function documentFile(user: UserDocument, kind: DocumentKind): StoredFile {
  const doc = kind === 'id' ? user.idDocument : user.incomeDocument;
  if (!doc) throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Document not uploaded');
  // copy fields explicitly: spreading a Mongoose sub-document does not copy its values
  return {
    path: path.join(PRIVATE_DOC_DIR, path.basename(doc.path)),
    mimeType: doc.mimeType,
    originalName: doc.originalName
  };
}

export const guardianService = {
  // ---------- the Pet Guardian themself ----------

  async getProfile(userId: string) {
    return toGuardianProfile(await loadGuardian(userId));
  },

  async updateProfile(userId: string, data: GuardianProfileDto) {
    const updated = await userRepository.updateGuardian(userId, data);
    if (!updated) throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Pet Guardian not found');
    return toGuardianProfile(updated);
  },

  async submitVerification(
    userId: string,
    files: {idDocument?: Express.Multer.File[]; incomeDocument?: Express.Multer.File[]}
  ) {
    const user = await loadGuardian(userId);
    if (!isProfileComplete(user)) {
      throw new ApiError(400, ErrorCodes.VALIDATION_ERROR, 'Complete your profile first');
    }
    if (user.verificationStatus === 'verified') {
      throw new ApiError(409, ErrorCodes.INVALID_STATE, 'Your account is already verified');
    }
    const id = files.idDocument?.[0];
    const income = files.incomeDocument?.[0];
    if (!id || !income) {
      throw new ApiError(
        400,
        ErrorCodes.VALIDATION_ERROR,
        'Upload both a valid ID and a proof of occupation or income'
      );
    }
    const stored = (f: Express.Multer.File): StoredFile => ({
      path: f.filename,
      mimeType: f.mimetype,
      originalName: f.originalname.slice(0, 120)
    });
    const updated = await userRepository.updateGuardian(userId, {
      idDocument: stored(id),
      incomeDocument: stored(income),
      verificationStatus: 'pending',
      verificationSubmittedAt: new Date(),
      verificationNote: ''
    });
    return toGuardianProfile(updated!);
  },

  async ownDocument(userId: string, kind: DocumentKind) {
    return documentFile(await loadGuardian(userId), kind);
  },

  // ---------- Adoption staff ----------

  async list(status?: VerificationStatus) {
    const statuses: VerificationStatus[] = status
      ? [status]
      : ['pending', 'verified', 'rejected', 'not_submitted'];
    const users = await userRepository.listByVerification(statuses);
    return users.map(u => ({
      id: String(u._id),
      name: `${u.firstName} ${u.lastName}`,
      email: u.email,
      phone: u.phone ?? '',
      verificationStatus: (u.verificationStatus ?? 'not_submitted') as VerificationStatus,
      submittedAt: u.verificationSubmittedAt ?? null,
      joinedAt: u.createdAt
    }));
  },

  async detail(id: string) {
    const user = await loadGuardian(id);
    const applications = await applicationRepository.list({guardianId: id});
    return {
      guardian: toGuardianProfile(user),
      applicationCount: applications.length
    };
  },

  async decide(id: string, decision: 'approve' | 'reject', note: string, actor: Actor) {
    const user = await loadGuardian(id);
    if (user.verificationStatus !== 'pending') {
      throw new ApiError(409, ErrorCodes.INVALID_STATE, 'This guardian has no pending verification');
    }
    const approved = decision === 'approve';
    const updated = await userRepository.updateGuardian(id, {
      verificationStatus: approved ? 'verified' : 'rejected',
      verificationNote: note,
      verifiedAt: approved ? new Date() : null,
      verifiedBy: new mongoose.Types.ObjectId(actor.id)
    });

    await auditService.record({
      actorId: actor.id,
      action: approved ? 'guardian.verified' : 'guardian.rejected',
      target: {id, label: `${user.firstName} ${user.lastName} (${user.email})`},
      details: note ? {note} : null
    });

    notifyService.guardian(
      user,
      approved ? 'You are verified — you can now apply to adopt' : 'Your Neko verification needs another look',
      approved ? "You're verified!" : 'We could not verify your documents yet',
      approved
        ? ['Our team checked your documents. You can now apply to adopt any animal marked Available on the Neko site.']
        : [`Reason: ${note}`, 'Log in to your Neko account to upload new documents.']
    );

    return toGuardianProfile(updated!);
  },

  async document(id: string, kind: DocumentKind) {
    return documentFile(await loadGuardian(id), kind);
  }
};
