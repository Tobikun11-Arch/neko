import {httpClient} from './httpClient';

type RegisterRequest = {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
};

type RegisterResponse = {
  id: string;
  email: string;
};

/** `user` = Pet Guardian account, `admin` = shelter account (Super Admin, Admin, Staff) */
export type AccountType = 'admin' | 'user';
export type Role = 'super_admin' | 'admin' | 'staff' | 'pet_guardian';
export type Department = 'rescue' | 'veterinary' | 'adoption' | 'donations';

export type MeUser = {
  id: string;
  type: AccountType;
  role: Role;
  firstName: string;
  lastName: string;
  email: string;
  /** Only staff have a department */
  department: Department | null;
  /** Accounts created by the Super Admin must replace their temporary password */
  mustChangePassword: boolean;
  /** Profile photo URL, or null to show initials */
  avatar: string | null;
};

type LoginResponse = {
  user: {
    id: string;
    email: string;
    type: AccountType;
    role: Role;
  };
};
type LogoutResponse = {message: string};

type MeResponse = {
  user: MeUser;
};

export async function registerCustomer(data: RegisterRequest) {
  const res = await httpClient.post<RegisterResponse>('/auth/register', data);
  return res.data;
}

export async function verifyCustomerEmail(params: {
  email: string;
  code: string;
}) {
  const res = await httpClient.post<{message: string}>('/auth/verify', params);
  return res.data;
}

export async function resendVerificationCode(params: {email: string}) {
  const res = await httpClient.post<{message: string}>(
    '/auth/resend-verification',
    params
  );
  return res.data;
}

export async function login(params: {email: string; password: string}) {
  const res = await httpClient.post<LoginResponse>('/auth/login', params);
  return res.data;
}

/** Sign in (or sign up) a Pet Guardian with the ID token from "Sign in with Google" */
export async function loginWithGoogle(credential: string) {
  const res = await httpClient.post<LoginResponse & {created: boolean}>('/auth/google', {credential});
  return res.data;
}

export async function logout() {
  const res = await httpClient.post<LogoutResponse>('/auth/logout');
  return res.data;
}

export async function sendPasswordResetCode(params: {email: string}) {
  const res = await httpClient.post<{message: string}>(
    '/auth/forgot-password',
    params
  );
  return res.data;
}

export async function resendPasswordResetCode(params: {email: string}) {
  const res = await httpClient.post<{message: string}>(
    '/auth/resend-reset-code',
    params
  );
  return res.data;
}

export async function verifyPasswordResetCode(params: {
  email: string;
  code: string;
}) {
  const res = await httpClient.post<{message: string}>(
    '/auth/verify-reset-code',
    params
  );
  return res.data;
}

export async function resetPassword(params: {
  email: string;
  code: string;
  newPassword: string;
}) {
  const res = await httpClient.post<{message: string}>(
    '/auth/reset-password',
    params
  );
  return res.data;
}


export async function getMe() {
  const res = await httpClient.get<MeResponse>('/auth/me');
  return res.data;
}

/** Replaces the profile photo (JPG, PNG or WEBP, up to 5 MB) */
export async function uploadAvatar(file: File) {
  const form = new FormData();
  form.append('photo', file);
  // multipart, not the client's JSON default (axios would turn FormData into JSON and drop the file)
  return (await httpClient.put<{avatar: string}>('/auth/avatar', form, {headers: {'Content-Type': 'multipart/form-data'}})).data;
}

export async function removeAvatar() {
  return (await httpClient.delete<{avatar: null}>('/auth/avatar')).data;
}

export async function changePassword(params: {
  currentPassword: string;
  newPassword: string;
}) {
  const res = await httpClient.put<{message: string}>(
    '/auth/password',
    params
  );
  return res.data;
}
