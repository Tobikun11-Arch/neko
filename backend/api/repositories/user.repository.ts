import {UserDocument, UserModel} from '../models/User.model';

export const userRepository = {
  findByEmail: (email: string) =>
    UserModel.findOne({email: email.toLowerCase()}).exec(),

  findById: (id: string) => UserModel.findById(id).exec(),

  findByGoogleId: (googleId: string) => UserModel.findOne({googleId}).exec(),

  /** Links a Google account; Google already proved the email, so it counts as verified */
  linkGoogle: (userId: string, googleId: string) =>
    UserModel.findByIdAndUpdate(
      userId,
      {googleId, isVerified: true, verificationCode: null, verificationExpiry: null},
      {new: true}
    ).exec(),

  listAll: () => UserModel.find({}).exec(),

  countAll: () => UserModel.countDocuments({}).exec(),

  countVerified: () => UserModel.countDocuments({isVerified: true}).exec(),

  /** Pet Guardian profile / verification fields */
  updateGuardian: (userId: string, data: Partial<UserDocument>) =>
    UserModel.findByIdAndUpdate(userId, data, {new: true}).exec(),

  listByVerification: (statuses: UserDocument['verificationStatus'][]) =>
    UserModel.find({verificationStatus: {$in: statuses}})
      .select('firstName lastName email phone verificationStatus verificationSubmittedAt verifiedAt createdAt')
      .sort({verificationSubmittedAt: -1, createdAt: -1})
      .lean()
      .exec(),

  countByVerification: async () => {
    const rows = await UserModel.aggregate<{_id: string; n: number}>([
      {$group: {_id: '$verificationStatus', n: {$sum: 1}}}
    ]);
    return Object.fromEntries(rows.map(r => [r._id ?? 'not_submitted', r.n])) as Record<string, number>;
  },

  findManyByIds: (ids: string[]) =>
    UserModel.find({_id: {$in: ids}})
      .select('firstName lastName email phone verificationStatus')
      .lean()
      .exec(),

  create: (data: Partial<UserDocument>) => UserModel.create(data),

  updateProfile: (
    userId: string,
    data: Partial<
      Pick<
        UserDocument,
        'firstName' | 'lastName' | 'username' | 'email'
      >
    >
  ) => UserModel.updateOne({_id: userId}, data).exec(),

  updatePassword: (userId: string, passwordHash: string) =>
    UserModel.updateOne({_id: userId}, {passwordHash}).exec(),

  setAvatar: (userId: string, avatar: string | null) => UserModel.updateOne({_id: userId}, {avatar}).exec(),

  setVerificationCode: (email: string, code: string, expiry: Date) =>
    UserModel.updateOne(
      {email: email.toLowerCase()},
      {verificationCode: code, verificationExpiry: expiry}
    ).exec(),

  clearVerificationCode: (email: string) =>
    UserModel.updateOne(
      {email: email.toLowerCase()},
      {verificationCode: null, verificationExpiry: null}
    ).exec(),

  setResetCode: (email: string, code: string, expiry: Date) =>
    UserModel.updateOne(
      {email: email.toLowerCase()},
      {resetCode: code, resetExpiry: expiry}
    ).exec(),

  clearResetCode: (email: string) =>
    UserModel.updateOne(
      {email: email.toLowerCase()},
      {resetCode: null, resetExpiry: null}
    ).exec(),

  markVerified: (email: string) =>
    UserModel.updateOne(
      {email: email.toLowerCase()},
      {isVerified: true, verificationCode: null, verificationExpiry: null}
    ).exec()
};