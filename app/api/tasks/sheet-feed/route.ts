import { NextResponse } from 'next/server';
import { queryAll } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { canViewAllFacultyTasks, isDeanOrAdmin } from '@/lib/permissions';
import { parseAssignedMembers } from '@/lib/taskFilters';

const DEFAULT_FEED_TOKEN = 'biotech-sheet-sync-2026';
const FOLLOW_UP_SPREADSHEET_ID = '18ptos5jsQWknMQUy9AEjhhyAlCvmlU_LreOlHALGUcA';

const MONTHLY_FOLLOW_UP_TABS = [
  { name: 'September', gid: '1987431836' },
  { name: 'October', gid: '1549628634' },
  { name: 'November', gid: '1427365837' },
];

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

function formatStatusLabel(status: string | null | undefined): string {
  const s = String(status || 'pending').toLowerCase().trim();
  if (s === 'done' || s === 'completed') return 'Completed';
  if (s === 'in_progress' || s === 'in progress') return 'In Progress';
  if (s === 'under_review' || s === 'under review') return 'Under Review';
  if (s === 'revision_requested') return 'Revision Requested';
  return 'Pending';
}

function formatPriorityLabel(priority: string | null | undefined): string {
  const p = String(priority || 'medium').toLowerCase().trim();
  if (p === 'urgent') return 'Urgent';
  if (p === 'high') return 'High';
  if (p === 'intermediate' || p === 'medium') return 'Intermediate';
  if (p === 'low') return 'Low';
  return priority ? String(priority).trim() : 'Intermediate';
}

/**
 * RFC-4180 CSV parser supporting multiline quoted cells (like the Follow-Up banner).
 */
function parseCsvGrid(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      row.push(cell.trim());
      cell = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

async function fetchMonthlyFollowUpRows(): Promise<Record<string, any[][]>> {
  const tabRows: Record<string, any[][]> = {};

  await Promise.all(
    MONTHLY_FOLLOW_UP_TABS.map(async (tab) => {
      try {
        const csvUrl = `https://docs.google.com/spreadsheets/d/${FOLLOW_UP_SPREADSHEET_ID}/export?format=csv&gid=${tab.gid}`;
        const res = await fetch(csvUrl, { cache: 'no-store' });
        if (!res.ok) return;
        const text = await res.text();
        const grid = parseCsvGrid(text);

        // Locate header row containing "Task" and "Priority"
        const headerIdx = grid.findIndex((r) => {
          const joined = r.join(' ').toLowerCase();
          return joined.includes('task') && joined.includes('priority');
        });
        if (headerIdx === -1) return;

        const headers = grid[headerIdx].map((h) => h.toLowerCase().trim());
        const idxTask = headers.findIndex((h) => h === 'task' || (h.includes('task') && !h.includes('owner')));
        const idxPriority = headers.findIndex((h) => h.includes('priority'));
        const idxOwner = headers.findIndex((h) => h.includes('owner'));
        const idxStatus = headers.findIndex((h) => h.includes('status'));
        const idxComment = headers.findIndex((h) => h.includes('comment'));
        const idxStart = headers.findIndex((h) => h.includes('start'));
        const idxDue = headers.findIndex((h) => h.includes('due date'));
        const idxDueTime = headers.findIndex((h) => h.includes('due time'));
        const idxReceived = headers.findIndex((h) => h.includes('received'));

        const parsed: any[][] = [];
        for (let r = headerIdx + 1; r < grid.length; r++) {
          const cols = grid[r];
          const taskTitle = (idxTask >= 0 ? cols[idxTask] : cols[0] || '').trim();
          if (!taskTitle) continue;

          parsed.push([
            taskTitle,
            formatPriorityLabel(idxPriority >= 0 ? cols[idxPriority] : ''),
            (idxOwner >= 0 ? cols[idxOwner] : '').trim(),
            formatStatusLabel(idxStatus >= 0 ? cols[idxStatus] : ''),
            (idxComment >= 0 ? cols[idxComment] : '').trim(),
            (idxStart >= 0 ? cols[idxStart] : '').trim(),
            (idxDue >= 0 ? cols[idxDue] : '').trim(),
            (idxDueTime >= 0 ? cols[idxDueTime] : '').trim() || 'Not Specified',
            (idxReceived >= 0 ? cols[idxReceived] : '').trim(),
            tab.name,
            '',
            '',
          ]);
        }

        tabRows[tab.name] = parsed;
      } catch {
        // Non-blocking fallback if a sheet tab is temporarily unreachable
      }
    })
  );

  return tabRows;
}

/**
 * GET /api/tasks/sheet-feed
 * Read-only JSON feed for Google Apps Script to auto-populate the Task Tracker Google Sheet
 * matching the exact monthly Follow-Up Sheet structure without Google Cloud Console.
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

    const [rawTasks, monthlyTabs] = await Promise.all([
      queryAll(
        `SELECT t.*, u.full_name as assignee_name
         FROM tasks t
         LEFT JOIN users u ON t.assigned_to_id = u.id
         WHERE t.parent_task_id IS NULL
         ORDER BY COALESCE(t.tr, t.id) ASC`
      ) as Promise<any[]>,
      fetchMonthlyFollowUpRows(),
    ]);

    const headers = [
      'Task',
      'Priority',
      'Task Owner',
      'Status',
      'Comment',
      'Start date',
      'Due date',
      'Due Time',
      'Received By',
      'Month / Category',
      'Google Drive Link',
      'Dean Review',
    ];

    // Deduplicate portal tasks by normalized title + category so shared group tasks appear cleanly once
    const seenPortalKeys = new Set<string>();
    const portalRows: any[][] = [];
    for (const t of rawTasks) {
      const normTitle = String(t.title || '').trim().toLowerCase();
      if (!normTitle) continue;
      const dedupeKey = t.group_id ? `grp:${t.group_id}` : `title:${normTitle}`;
      if (seenPortalKeys.has(dedupeKey)) continue;
      seenPortalKeys.add(dedupeKey);

      const members = parseAssignedMembers(t.assigned_members);
      const ownerDisplay = t.task_owner_name || (members.length > 0 ? members.join(', ') : t.assignee_name || 'Dean Office');

      portalRows.push([
        t.title || '',
        formatPriorityLabel(t.priority),
        ownerDisplay,
        formatStatusLabel(t.status),
        t.completion_notes || t.description || '',
        formatDateMDY(t.start_date || t.created_at),
        formatDateMDY(t.deadline),
        t.due_time || 'Not Specified',
        t.received_by || 'Prof. Dr. Gehan Safwat',
        t.category || t.department || 'Portal Tasks',
        t.drive_link || '',
        t.dean_acknowledged ? 'Approved' : (t.dean_feedback || 'Pending'),
      ]);
    }

    // Build combined rows: Monthly Follow-Up tasks + Portal tasks (avoiding exact title duplicates)
    const combinedRows: any[][] = [];
    const seenCombinedTitles = new Set<string>();

    for (const tabName of ['September', 'October', 'November']) {
      for (const r of monthlyTabs[tabName] || []) {
        const key = String(r[0] || '').trim().toLowerCase();
        seenCombinedTitles.add(key);
        combinedRows.push(r);
      }
    }
    for (const r of portalRows) {
      const key = String(r[0] || '').trim().toLowerCase();
      if (!seenCombinedTitles.has(key)) {
        seenCombinedTitles.add(key);
        combinedRows.push(r);
      }
    }

    let completed = 0;
    let inProgress = 0;
    let pending = 0;
    let overdue = 0;
    const now = Date.now();

    for (const r of combinedRows) {
      const status = String(r[3] || '').toLowerCase();
      if (status === 'completed') {
        completed++;
      } else if (status === 'in progress' || status === 'under review') {
        inProgress++;
      } else {
        pending++;
      }
      if (r[6] && status !== 'completed') {
        const dl = new Date(r[6]).getTime();
        if (!isNaN(dl) && dl < now) overdue++;
      }
    }

    const tabs: Record<string, any[][]> = {
      ...(monthlyTabs['September'] ? { September: monthlyTabs['September'] } : {}),
      ...(monthlyTabs['October'] ? { October: monthlyTabs['October'] } : {}),
      ...(monthlyTabs['November'] ? { November: monthlyTabs['November'] } : {}),
      'Portal Tasks': portalRows,
      'All Tasks': combinedRows,
    };

    return NextResponse.json({
      success: true,
      banner: 'Faculty of Biotechnology\nFollow-Up Tasks\nFall 2026',
      headers,
      rows: combinedRows,
      tabs,
      summary: {
        total: combinedRows.length,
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
