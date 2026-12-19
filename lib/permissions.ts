import { FacultyCommittee, User } from '@/types';

const LEADERSHIP_IDS = new Set([99, 6496, 6591]);
const ASMAA_USER_ID = 5001;
const ASMAA_EMAILS = new Set(['asaleh@msa.edu.eg', 'asmaa.abdelhameed@msa.edu.eg']);
const ABDELRAHMAN_SAAD_ID = 3010;
const ABDELRAHMAN_SAAD_EMAIL = 'abdsaad@msa.edu.eg';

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

/**
 * Only Prof. Dr. Gehan Safwat, Ms. Asmaa Abdelhamid, LA. Abdelrahman Saad, and Super Admin
 * are permitted to view all faculty tasks across the portal.
 */
export function canViewAllFacultyTasks(user: UserLike): boolean {
  if (!user) return false;
  const email = (user.email || '').toLowerCase();
  return (
    user.role === 'admin' ||
    user.id === 99 ||
    user.id === 6496 ||
    email === 'gehan.safwat@msa.edu.eg' ||
    user.id === ASMAA_USER_ID ||
    ASMAA_EMAILS.has(email) ||
    user.id === ABDELRAHMAN_SAAD_ID ||
    email === ABDELRAHMAN_SAAD_EMAIL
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

/**
 * Formats a staff member's display name without duplicating their academic title
 * when `fullName` already starts with `title` (e.g., "LA. Abdelrahman Saad").
 */
export function formatStaffDisplayName(title?: string | null, fullName?: string | null): string {
  const cleanTitle = (title || '').trim();
  const cleanName = (fullName || '').trim();
  if (!cleanName) return cleanTitle;
  if (!cleanTitle) return cleanName;

  const lowerName = cleanName.toLowerCase();
  const lowerTitle = cleanTitle.toLowerCase();
  const titleNoDot = lowerTitle.replace(/\.+$/, '');

  if (
    lowerName.startsWith(lowerTitle + ' ') ||
    lowerName === lowerTitle ||
    (titleNoDot && (lowerName.startsWith(titleNoDot + '. ') || lowerName.startsWith(titleNoDot + ' ')))
  ) {
    return cleanName;
  }
  return `${cleanTitle} ${cleanName}`;
}

/**
 * Extracts 2-letter personal initials after stripping academic titles
 * (e.g., "Prof. Dr. Gehan Safwat" -> "GS", "TA. Hala Moataz" -> "HM").
 */
export function getStaffInitials(fullName?: string | null): string {
  const cleaned = (fullName || '')
    .replace(/^(prof\.?\s*dr\.?|assoc\.?\s*prof\.?|asst\.?\s*prof\.?|prof\.?|dr\.?|la\.?|ta\.?|ra\.?|eng\.?|ms\.?|mrs\.?|mr\.?)\s+/gi, '')
    .replace(/^(prof\.?\s*dr\.?|dr\.?|la\.?|ta\.?|eng\.?|ms\.?|mr\.?)\s+/gi, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
