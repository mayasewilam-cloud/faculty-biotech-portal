import { FacultyCommittee, User } from '@/types';

const LEADERSHIP_IDS = new Set([99, 6496, 6591]);
const ASMAA_USER_ID = 5001;
const ASMAA_EMAILS = new Set(['asaleh@msa.edu.eg', 'asmaa.abdelhameed@msa.edu.eg']);

type UserLike = Pick<User, 'id' | 'role' | 'email'> | null | undefined;

export function isDeanOrAdmin(user: UserLike): boolean {
  if (!user) return false;
  return (
    user.role === 'admin' ||
    user.role === 'dean' ||
    user.role === 'vice_dean' ||
    LEADERSHIP_IDS.has(user.id)
  );
}

export function isDeanMeetingCoordinator(user: UserLike): boolean {
  if (!user) return false;
  if (isDeanOrAdmin(user)) return true;
  const email = (user.email || '').toLowerCase();
  return user.id === ASMAA_USER_ID || ASMAA_EMAILS.has(email);
}

export function isUserInCommittee(user: UserLike, comm: FacultyCommittee): boolean {
  if (!user) return false;
  return (
    comm.chair_id === user.id ||
    comm.rapporteur_id === user.id ||
    (comm.members || []).some((m) => m.user_id === user.id)
  );
}
