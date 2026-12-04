import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { queryAll } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { isDeanOrAdmin } from '@/lib/permissions';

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

function sanitizeSheetName(raw: string, used: Set<string>): string {
  const cleaned = (raw || 'General')
    .replace(/[\\/*?:[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28) || 'General';
  let candidate = cleaned;
  let counter = 2;
  while (used.has(candidate.toLowerCase())) {
    candidate = `${cleaned.slice(0, 25)} (${counter})`;
    counter++;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

function styleStatusCell(cell: ExcelJS.Cell, status: string) {
  const s = (status || 'pending').toLowerCase();
  if (s === 'done' || s === 'completed') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
    cell.font = { bold: true, color: { argb: 'FF065F46' }, size: 10 };
  } else if (s === 'in_progress') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
    cell.font = { bold: true, color: { argb: 'FF1E40AF' }, size: 10 };
  } else if (s === 'revision_requested') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
    cell.font = { bold: true, color: { argb: 'FF991B1B' }, size: 10 };
  } else {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
    cell.font = { bold: true, color: { argb: 'FF92400E' }, size: 10 };
  }
}

function stylePriorityCell(cell: ExcelJS.Cell, priority: string) {
  const p = (priority || 'medium').toLowerCase();
  if (p === 'urgent' || p === 'high') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
    cell.font = { bold: true, color: { argb: 'FF991B1B' }, size: 10 };
  } else if (p === 'medium') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
    cell.font = { bold: true, color: { argb: 'FF92400E' }, size: 10 };
  } else {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    cell.font = { bold: true, color: { argb: 'FF334155' }, size: 10 };
  }
}

function populateTaskSheet(sheet: ExcelJS.Worksheet, rowsData: any[]) {
  const columns: Partial<ExcelJS.Column>[] = [
    { header: 'Tr', key: 'tr', width: 8 },
    { header: 'Task', key: 'task', width: 38 },
    { header: 'Priority', key: 'priority', width: 13 },
    { header: 'Task Owner', key: 'owner', width: 24 },
    { header: 'Status', key: 'status', width: 18 },
    { header: 'Comment', key: 'comment', width: 36 },
    { header: 'Start date', key: 'start_date', width: 14 },
    { header: 'Due date', key: 'due_date', width: 14 },
    { header: 'Due Time', key: 'due_time', width: 15 },
    { header: 'Received By', key: 'received_by', width: 26 },
    { header: 'Google Drive Link', key: 'drive_link', width: 32 },
    { header: 'Attached File', key: 'attached_file', width: 28 },
    { header: 'Action Plan', key: 'action_plan', width: 38 },
  ];
  sheet.columns = columns;
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  sheet.autoFilter = { from: 'A1', to: 'M1' };

  const headerRow = sheet.getRow(1);
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF154734' } };
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF0F3526' } },
      bottom: { style: 'medium', color: { argb: 'FF0F3526' } },
      left: { style: 'thin', color: { argb: 'FF1E6B4C' } },
      right: { style: 'thin', color: { argb: 'FF1E6B4C' } },
    };
  });

  rowsData.forEach((t, idx) => {
    const row = sheet.addRow({
      tr: t.tr || t.id,
      task: t.title || '',
      priority: (t.priority || 'medium').toUpperCase(),
      owner: t.task_owner_name || t.assignee_name || 'Dean Office',
      status: (t.status || 'pending').toUpperCase(),
      comment: t.completion_notes || t.description || '',
      start_date: formatDateMDY(t.start_date || t.created_at),
      due_date: formatDateMDY(t.deadline),
      due_time: t.due_time || 'Not Specified',
      received_by: t.received_by || 'Prof. Dr. Gehan Safwat',
      drive_link: t.drive_link || '',
      attached_file: t.attachment_url || t.completion_url || '',
      action_plan: t.action_plan || '',
    });

    row.alignment = { vertical: 'top', wrapText: true };
    if (idx % 2 === 1) {
      row.eachCell((cell) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      });
    }
    row.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
    });

    stylePriorityCell(row.getCell('priority'), t.priority);
    styleStatusCell(row.getCell('status'), t.status);
  });
}

// GET /api/tasks/export-excel: Generate a formatted multi-sheet .xlsx workbook report
export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const scope = searchParams.get('scope') || 'all';

    const rawTasks = (await queryAll(
      `SELECT t.*, u.full_name as assignee_name
       FROM tasks t
       LEFT JOIN users u ON t.assigned_to_id = u.id
       ORDER BY COALESCE(t.tr, t.id) ASC`
    )) as any[];

    const canViewAllNotes = isDeanOrAdmin(user);
    const tasks = rawTasks
      .filter((t) => {
        if (scope === 'my_tasks') {
          return t.assigned_to_id === user.id || String(t.assigned_members || '').toLowerCase().includes((user.full_name || '').toLowerCase());
        }
        return true;
      })
      .map((t) => {
        const canSeePrivateNotes =
          canViewAllNotes ||
          user.id === t.assigned_to_id ||
          user.id === t.assigned_by_id ||
          user.id === t.task_owner_id;
        return {
          ...t,
          completion_notes: canSeePrivateNotes ? t.completion_notes : null,
        };
      });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Faculty of Biotechnology Portal — MSA University';
    workbook.created = new Date();

    const usedNames = new Set<string>(['executive summary', 'all tasks (master)']);

    // 1. Executive Summary Sheet
    const summarySheet = workbook.addWorksheet('Executive Summary');
    summarySheet.columns = [
      { header: 'Category / Metric', key: 'label', width: 42 },
      { header: 'Total Tasks', key: 'total', width: 16 },
      { header: 'Completed', key: 'done', width: 16 },
      { header: 'In Progress', key: 'in_progress', width: 16 },
      { header: 'Pending / Overdue', key: 'pending', width: 20 },
      { header: 'Completion %', key: 'rate', width: 16 },
    ];

    summarySheet.mergeCells('A1:F1');
    const titleCell = summarySheet.getCell('A1');
    titleCell.value = 'MSA University — Faculty of Biotechnology | Follow-Up Report';
    titleCell.font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF072618' } };
    titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    summarySheet.getRow(1).height = 32;

    summarySheet.mergeCells('A2:F2');
    const subCell = summarySheet.getCell('A2');
    subCell.value = `Generated on ${new Date().toLocaleString('en-GB')} by ${user.full_name}`;
    subCell.font = { italic: true, size: 10, color: { argb: 'FF475569' } };
    summarySheet.getRow(2).height = 20;

    const headerRow = summarySheet.getRow(4);
    headerRow.values = ['Category / Metric', 'Total Tasks', 'Completed', 'In Progress', 'Pending / Overdue', 'Completion %'];
    headerRow.height = 24;
    headerRow.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF154734' } };
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });

    const totalCount = tasks.length;
    const doneCount = tasks.filter((t) => t.status === 'done').length;
    const progCount = tasks.filter((t) => t.status === 'in_progress').length;
    const pendCount = totalCount - doneCount - progCount;
    const overallRate = totalCount > 0 ? `${Math.round((doneCount / totalCount) * 100)}%` : '0%';

    const overallRow = summarySheet.addRow(['ALL FACULTY TASKS (OVERALL)', totalCount, doneCount, progCount, pendCount, overallRate]);
    overallRow.font = { bold: true };
    overallRow.eachCell((c) => {
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    });

    const byCategory = new Map<string, any[]>();
    for (const t of tasks) {
      const cat = t.category || t.department || 'General Directives';
      if (!byCategory.has(cat)) byCategory.set(cat, []);
      byCategory.get(cat)!.push(t);
    }

    for (const [cat, catTasks] of byCategory.entries()) {
      const cTotal = catTasks.length;
      const cDone = catTasks.filter((t) => t.status === 'done').length;
      const cProg = catTasks.filter((t) => t.status === 'in_progress').length;
      const cPend = cTotal - cDone - cProg;
      const cRate = cTotal > 0 ? `${Math.round((cDone / cTotal) * 100)}%` : '0%';
      summarySheet.addRow([cat, cTotal, cDone, cProg, cPend, cRate]);
    }

    // 2. All Tasks (Master)
    const masterSheet = workbook.addWorksheet('All Tasks (Master)');
    populateTaskSheet(masterSheet, tasks);

    // 3. Per-Category Worksheets (mirroring multi-tab reference workbook)
    for (const [cat, catTasks] of byCategory.entries()) {
      const sheetName = sanitizeSheetName(cat, usedNames);
      const catSheet = workbook.addWorksheet(sheetName);
      populateTaskSheet(catSheet, catTasks);
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const dateTag = new Date().toISOString().split('T')[0];

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="Faculty_of_Biotechnology_Report_${dateTag}.xlsx"`,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to generate Excel report' }, { status: 500 });
  }
}
