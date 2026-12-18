import { NextResponse } from 'next/server';
import { queryAll } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { canViewAllFacultyTasks, isDeanOrAdmin } from '@/lib/permissions';
import { parseAssignedMembers } from '@/lib/taskFilters';

const DEFAULT_FEED_TOKEN = 'biotech-sheet-sync-2026';

function formatDateMDY(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
  } catch {
    return String(dateStr);
  }
}

/**
 * GET /api/tasks/sheet-feed
 * Read-only JSON feed for Google Apps Script to auto-populate the Task Tracker Google Sheet
 * without needing Google Cloud Console or Service Account credentials.
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const providedToken = searchParams.get('token') || req.headers.get('x-sheet-feed-token') || '';
    const expectedToken = process.env.SHEET_FEED_SECRET || DEFAULT_FEED_TOKEN;

    let authorized = providedToken === expectedToken;
    if (!authorized) {
      const user = await getCurrentUser();
      if (user && (isDeanOrAdmin(user) || canViewAllFacultyTasks(user))) {
        authorized = true;
      }
    }

    if (!authorized) {
      return NextResponse.json({ error: 'Unauthorized: Valid token or leadership session required.' }, { status: 401 });
    }

    const rawTasks = (await queryAll(
      `SELECT t.*, u.full_name as assignee_name
       FROM tasks t
       LEFT JOIN users u ON t.assigned_to_id = u.id
       WHERE t.parent_task_id IS NULL
       ORDER BY COALESCE(t.tr, t.id) ASC`
    )) as any[];

    const now = Date.now();
    let completed = 0;
    let inProgress = 0;
    let pending = 0;
    let overdue = 0;

    const headers = [
      'Tr',
      'Task',
      'Category / Pillar',
      'Priority',
      'Task Owner',
      'Assigned Team',
      'Status',
      'Comment / Notes',
      'Start Date',
      'Due Date',
      'Due Time',
      'Received By',
      'Google Drive Link',
      'Action Plan',
      'Dean Review',
    ];

    const rows = rawTasks.map((t) => {
      const status = String(t.status || 'pending').toLowerCase();
      if (status === 'done' || status === 'completed') {
        completed++;
      } else if (status === 'in_progress') {
        inProgress++;
      } else {
        pending++;
      }
      if (t.deadline && status !== 'done' && status !== 'completed') {
        const dl = new Date(t.deadline).getTime();
        if (!isNaN(dl) && dl < now) overdue++;
      }

      const members = parseAssignedMembers(t.assigned_members);
      const assignedTeam = members.length > 0 ? members.join(', ') : (t.assignee_name || 'Dean Office');

      return [
        t.tr || t.id,
        t.title || '',
        t.category || t.department || 'General',
        String(t.priority || 'medium').toUpperCase(),
        t.task_owner_name || t.assignee_name || 'Dean Office',
        assignedTeam,
        status.toUpperCase(),
        t.completion_notes || t.description || '',
        formatDateMDY(t.start_date || t.created_at),
        formatDateMDY(t.deadline),
        t.due_time || 'Not Specified',
        t.received_by || 'Prof. Dr. Gehan Safwat',
        t.drive_link || '',
        t.action_plan || '',
        t.dean_acknowledged ? 'Approved' : (t.dean_feedback || 'Pending'),
      ];
    });

    return NextResponse.json({
      success: true,
      headers,
      rows,
      summary: {
        total: rawTasks.length,
        completed,
        in_progress: inProgress,
        pending,
        overdue,
        generated_at: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to generate sheet feed' }, { status: 500 });
  }
}
