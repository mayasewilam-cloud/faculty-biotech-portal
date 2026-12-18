import { isUserAssignedToTask, parseAssignedMembers, filterTasksByScope } from '@/lib/taskFilters';
import { resolveStaffMember, isNameMatchingStaff, normalizeStaffName } from '@/lib/staff_matcher';
import { syncTasksFromGoogleSheet } from '@/lib/sheet_sync';
import { renderTaskDispatchTemplate, renderMultiMemberAssignmentTemplate, renderSupervisorAssignmentTemplate } from '@/lib/email';
import { createInAppNotification, enqueueNotificationEmail, processNotificationQueue } from '@/lib/notifications';

import { NextResponse } from 'next/server';
import { queryAll, queryFirst, execute } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { isDeanOrAdmin, canViewAllFacultyTasks } from '@/lib/permissions';

// GET /api/tasks: Retrieve tasks based on role and filters
export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Ensure baseline Fall 2026 directives and live Google Sheet tasks are loaded
    const g = globalThis as any;
    if (!g.__memoryTasks || g.__memoryTasks.length === 0) {
      const { FALL_2026_TASKS } = require('@/lib/fall_2026_seed_tasks');
      g.__memoryTasks = JSON.parse(JSON.stringify(FALL_2026_TASKS));
    }
    const hasSheetTasks = Array.isArray(g.__memoryTasks) && g.__memoryTasks.some((t: any) => t.source === 'sheet');
    if (!hasSheetTasks) {
      try {
        await syncTasksFromGoogleSheet();
      } catch (sheetErr) {
        console.warn('Auto sync sheet in GET /api/tasks:', sheetErr);
      }
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const department = searchParams.get('department');
    const hat_id = searchParams.get('hat_id');
    const committee_id = searchParams.get('committee_id');
    const priority = searchParams.get('priority');
    const assigneeId = searchParams.get('assigneeId');
    const search = searchParams.get('search');
    const exactDate = searchParams.get('exact_date');
    const dateFrom = searchParams.get('date_from');
    const dateTo = searchParams.get('date_to');
    const dueFilter = searchParams.get('due_filter');

    let query = `
      SELECT 
        t.*,
        assignee.full_name as assignee_name,
        assignee.title as assignee_title,
        assignee.email as assignee_email,
        assignee.role as assignee_role,
        assignee.department as assignee_department,
        assignee.avatar as assignee_avatar,
        creator.full_name as creator_name,
        creator.title as creator_title,
        h.name as hat_name,
        h.icon as hat_icon,
        h.color as hat_color
      FROM tasks t
      LEFT JOIN users assignee ON t.assigned_to_id = assignee.id
      LEFT JOIN users creator ON t.assigned_by_id = creator.id
      LEFT JOIN hats h ON t.hat_id = h.id
      WHERE 1=1
    `;

    const params: any[] = [];

    const isLeadership = user.role === 'dean' || user.role === 'admin' || user.role === 'vice_dean' || user.id === 99 || user.id === 6496 || user.id === 6591;

    // Role-based visibility: match direct id, task owner, or multi-member assignment for ALL non-leadership
    if (!isLeadership) {
      const cleanName = (user.full_name || '').replace(/^(prof\.|dr\.|assoc\.\s*prof\.|ms\.|mr\.|eng\.|la\.|ta\.|ra\.|l\.a\.|t\.a\.|mrs\.)\s*/gi, '').trim();
      const tokens = cleanName.split(/\s+/).filter((t: string) => t.length > 2 && !['prof', 'dr', 'la', 'ta', 'mr', 'ms', 'assoc'].includes(t.toLowerCase()));
      
      let memberClause = 't.assigned_members LIKE ? OR t.assigned_members LIKE ?';
      const memberParams = [`%${user.full_name}%`, `%${cleanName}%`];
      for (const tok of tokens) {
        memberClause += ' OR t.assigned_members LIKE ?';
        memberParams.push(`%${tok}%`);
      }

      query += ` AND (t.assigned_to_id = ? OR t.assigned_by_id = ? OR t.task_owner_id = ? OR (${memberClause}) OR assignee.full_name LIKE ? OR assignee.email LIKE ? OR t.committee_id IN (SELECT id FROM committees WHERE chair_id = ?))`;
      params.push(user.id, user.id, user.id, ...memberParams, `%${cleanName}%`, user.email || '', user.id);
    } else if (assigneeId && assigneeId !== 'all') {
      query += ` AND t.assigned_to_id = ?`;
      params.push(assigneeId);
    }

    if (status && status !== 'all') {
      if (status === 'overdue') {
        query += ` AND t.deadline < datetime('now') AND t.status != 'done'`;
      } else {
        query += ` AND t.status = ?`;
        params.push(status);
      }
    }

    if (department && department !== 'all') {
      query += ` AND t.department = ?`;
      params.push(department);
    }

    if (hat_id && hat_id !== 'all') {
      const hId = Number(hat_id);
      query += ` AND (t.hat_id = ? OR t.assigned_to_id IN (SELECT user_id FROM hat_members WHERE hat_id = ?))`;
      params.push(hId, hId);
    }

    if (committee_id && committee_id !== 'all') {
      const cId = Number(committee_id);
      query += ` AND (t.committee_id = ? OR t.assigned_to_id IN (SELECT user_id FROM committee_members WHERE committee_id = ?))`;
      params.push(cId, cId);
    }

    if (priority && priority !== 'all') {
      query += ` AND t.priority = ?`;
      params.push(priority);
    }

    // Date filters
    if (exactDate) {
      query += ` AND date(t.deadline) = date(?)`;
      params.push(exactDate);
    }

    if (dateFrom) {
      query += ` AND date(t.deadline) >= date(?)`;
      params.push(dateFrom);
    }

    if (dateTo) {
      query += ` AND date(t.deadline) <= date(?)`;
      params.push(dateTo);
    }

    if (dueFilter && dueFilter !== 'all') {
      if (dueFilter === 'overdue') {
        query += ` AND t.deadline < datetime('now') AND t.status != 'done'`;
      } else if (dueFilter === 'today') {
        query += ` AND date(t.deadline) = date('now')`;
      } else if (dueFilter === 'tomorrow') {
        query += ` AND date(t.deadline) = date('now', '+1 day')`;
      } else if (dueFilter === '3days') {
        query += ` AND t.deadline >= datetime('now') AND t.deadline <= datetime('now', '+3 days')`;
      } else if (dueFilter === 'week') {
        query += ` AND t.deadline >= datetime('now') AND t.deadline <= datetime('now', '+7 days')`;
      } else if (dueFilter === 'month') {
        query += ` AND t.deadline >= datetime('now') AND t.deadline <= datetime('now', '+30 days')`;
      }
    }

    if (search) {
      query += ` AND (t.title LIKE ? OR t.description LIKE ? OR assignee.full_name LIKE ?)`;
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    query += ` ORDER BY 
      CASE WHEN t.status = 'pending' THEN 1
           WHEN t.status = 'in_progress' THEN 2
           WHEN t.status = 'revision_requested' THEN 3
           ELSE 4 END,
      t.deadline ASC`;

    let rawTasks = await queryAll(query, params);

    // If zero tasks exist on initial startup, automatically sync from Google Sheet
    if ((!rawTasks || rawTasks.length === 0) && (user.role === 'dean' || user.role === 'admin' || user.id === 6496)) {
      try {
        await syncTasksFromGoogleSheet();
        rawTasks = await queryAll(query, params);
      } catch (e) {
        console.warn('Auto-sync on empty tasks notice:', e);
      }
    }

    let filtered = rawTasks || [];

    // Role-based visibility: non-leadership only sees their assigned tasks
    if (!isLeadership) {
      filtered = filterTasksByScope(filtered, user, false);
    } else if (assigneeId && assigneeId !== 'all') {
      const aId = Number(assigneeId);
      filtered = filtered.filter((t: any) => t.assigned_to_id === aId || t.task_owner_id === aId);
    }

    // Status filter
    if (status && status !== 'all') {
      if (status === 'overdue') {
        const now = new Date();
        filtered = filtered.filter((t: any) => t.status !== 'done' && t.deadline && new Date(t.deadline) < now);
      } else {
        filtered = filtered.filter((t: any) => t.status === status);
      }
    }

    // Department filter
    if (department && department !== 'all') {
      filtered = filtered.filter((t: any) => t.department === department || t.assignee_department === department);
    }

    // Priority filter
    if (priority && priority !== 'all') {
      filtered = filtered.filter((t: any) => t.priority === priority);
    }

    // Search filter
    if (search && search.trim()) {
      const term = search.toLowerCase().trim();
      filtered = filtered.filter((t: any) =>
        (t.title || '').toLowerCase().includes(term) ||
        (t.description || '').toLowerCase().includes(term) ||
        (t.assignee_name || '').toLowerCase().includes(term)
      );
    }

    // Enforce task visibility: only Dr. Gehan, Ms. Asmaa, LA. Abdelrahman Saad, and Admin can see everyone's tasks
    if (!canViewAllFacultyTasks(user)) {
      filtered = filtered.filter((t: any) =>
        t.assigned_to_id === user.id ||
        t.assigned_by_id === user.id ||
        t.task_owner_id === user.id ||
        isUserAssignedToTask(t, user) ||
        (t.task_owner_name && isNameMatchingStaff(t.task_owner_name, user))
      );
    }

    // Enforce strict confidentiality & private progress notes:
    // - Confidential tasks: only creator, assignee, and Dean/Admin can inspect files/reports
    // - Progress / completion_notes ("what I did"): only visible to Prof. Gehan (Dean/Admin), task creator/owner, and the assignee who wrote it (not other team members)
    const canViewAllNotes = isDeanOrAdmin(user);
    const tasks = filtered.map((t: any) => {
      const isConfidential = Boolean(t.is_confidential);
      const canSeePrivateNotes =
        canViewAllNotes ||
        user.id === t.assigned_to_id ||
        user.id === t.assigned_by_id ||
        user.id === t.task_owner_id;

      if (isConfidential && !canSeePrivateNotes) {
        return {
          ...t,
          completion_notes: '🔒 Confidential Submission (Restricted to requester)',
          completion_url: null,
          attachment_url: null,
          assigned_members: parseAssignedMembers(t.assigned_members),
        };
      }

      return {
        ...t,
        completion_notes: canSeePrivateNotes ? t.completion_notes : null,
        assigned_members: parseAssignedMembers(t.assigned_members),
      };
    });

    return NextResponse.json({ tasks });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/tasks: Upload/Create new task or form/file submission request
export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const g = globalThis as any;
    if (!g.__memoryTasks || g.__memoryTasks.length === 0) {
      const { FALL_2026_TASKS } = require('@/lib/fall_2026_seed_tasks');
      g.__memoryTasks = JSON.parse(JSON.stringify(FALL_2026_TASKS));
    }

    const body = await req.json();
    const isSubmissionRequest = Boolean(body.is_submission_request || body.submission_type || body.form_link || body.is_confidential);
    const isLeadership = user.role === 'admin' || user.id === 99 || user.id === 6496 || user.id === 6591 || user.role === 'dean' || user.role === 'vice_dean' || user.role === 'dept_head';
    // Any authenticated portal user may create a new task and assign team members;
    // official Dean approval flags remain gated to leadership.
    if (!isLeadership && !isSubmissionRequest && body.requires_dean_approval) {
      body.requires_dean_approval = 0;
    }

    const { 
      title, 
      description, 
      assigned_to_id, 
      assigned_to_ids,
      priority = 'medium', 
      deadline, 
      hat_id,
      committee_id,
      committee_name,
      attachment_name,
      attachment_type,
      attachment_size,
      attachment_url,
      tr,
      start_date,
      due_time,
      comment_type,
      received_by,
      form_link,
      google_form_url,
      category,
      assigned_members,
      submission_type = 'standard',
      is_confidential = 0,
      request_prompt,
      group_id,
      task_owner_id,
      task_owner_name,
      requires_dean_approval = 0,
      responsibility_model = 'standard',
      parent_task_id,
    } = body;

    let targetList = body.assigned_to_ids || body.target_user_ids || (body.assigned_to_id ? [body.assigned_to_id] : (body.assigned_to ? [body.assigned_to] : []));
    const assignedMembersList = Array.isArray(assigned_members) ? assigned_members : [];

    // Automatically resolve all names from assigned_members so EVERY designated member gets their task & notification
    if (assignedMembersList.length > 0) {
      const allStaffUsers = await queryAll('SELECT id, full_name, email, role, title, department FROM users');
      const resolvedIds: number[] = Array.isArray(targetList) ? targetList.map(Number) : [];
      for (const mName of assignedMembersList) {
        if (!mName || typeof mName !== 'string') continue;
        const match = resolveStaffMember(mName, allStaffUsers);
        if (match && !resolvedIds.includes(match.id)) {
          resolvedIds.push(match.id);
        }
      }
      // If specific staff members were resolved from assigned_members, and the current user is leadership (e.g. Dean 6496),
      // ensure leadership ID is not accidentally retained as a task recipient unless explicitly designated.
      if (resolvedIds.length > 0) {
        const staffOnlyIds = resolvedIds.filter(id => id !== user.id || assignedMembersList.some(m => isNameMatchingStaff(m, user)));
        targetList = staffOnlyIds.length > 0 ? staffOnlyIds : resolvedIds;
      }
    }

    if ((!targetList || targetList.length === 0) && assignedMembersList.length > 0) {
      targetList = [user.id];
    }

    const targetIds: number[] = Array.isArray(targetList) && targetList.length > 0 
      ? targetList.map(Number)
      : [user.id];

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const assignedHatId = hat_id ? Number(hat_id) : null;
    const assignedCommitteeId = committee_id ? Number(committee_id) : null;
    const reqGroupId = group_id || (targetIds.length > 1 ? `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}` : null);

    // Auto-assign sequential TR so task appears in Follow-up files and tables in sequence
    let assignedTr = tr ? Number(tr) : null;
    if (!assignedTr) {
      try {
        const maxTrRow = await queryFirst('SELECT MAX(tr) as max_tr FROM tasks') as any;
        const maxTr = maxTrRow && maxTrRow.max_tr ? Number(maxTrRow.max_tr) : 46;
        assignedTr = maxTr + 1;
      } catch {
        assignedTr = 47;
      }
    }
    
    // Prevent deep nesting and circular parent relationships (Option B guard)
    let validParentTaskId: number | null = null;
    if (parent_task_id) {
      const pId = Number(parent_task_id);
      const parentTask = await queryFirst('SELECT id, parent_task_id FROM tasks WHERE id = ?', [pId]) as any;
      if (parentTask) {
        validParentTaskId = parentTask.parent_task_id ? Number(parentTask.parent_task_id) : Number(parentTask.id);
      }
    }

    const createdTasks: any[] = [];

    for (const targetId of targetIds) {
      let assignee = await queryFirst('SELECT * FROM users WHERE id = ?', [targetId]) as any;
      if (!assignee) {
        assignee = await queryFirst('SELECT * FROM users WHERE id = ?', [user.id]) as any;
      }
      if (!assignee) continue;

      const result = await execute(`
        INSERT INTO tasks (
          title, description, assigned_by_id, assigned_to_id, department, hat_id, 
          committee_id, committee_name,
          priority, deadline, status, attachment_name, attachment_type, attachment_size, attachment_url,
          tr, start_date, due_time, comment_type, received_by, form_link, submission_type, 
          is_confidential, request_prompt, group_id,
          task_owner_id, task_owner_name, requires_dean_approval, responsibility_model, parent_task_id,
          drive_link, action_plan, google_form_url, assigned_members, category, source
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        title,
        description,
        user.id,
        assignee.id,
        category || assignee.department,
        assignedHatId,
        assignedCommitteeId,
        committee_name || null,
        priority,
        deadline,
        'pending',
        attachment_name || null,
        attachment_type || null,
        attachment_size ? Number(attachment_size) : null,
        attachment_url || null,
        assignedTr,
        start_date || new Date().toISOString().split('T')[0],
        due_time || 'Not Specified',
        comment_type || 'Comment',
        received_by || user.full_name,
        form_link || null,
        submission_type,
        is_confidential ? 1 : 0,
        request_prompt || description,
        reqGroupId,
        task_owner_id ? Number(task_owner_id) : null,
        task_owner_name || null,
        requires_dean_approval ? 1 : 0,
        responsibility_model || 'standard',
        validParentTaskId,
        body.drive_link || null,
        body.action_plan || null,
        google_form_url || null,
        assignedMembersList.length > 0 ? JSON.stringify(assignedMembersList) : JSON.stringify([assignee.full_name]),
        category || 'General Academic Directive',
        'portal'
      ]);

      const taskId = result.lastInsertRowid;

      // Record in Master Audit Log (Dean action)
      await execute(`
        INSERT INTO activity_logs (user_id, user_name, user_role, action_type, task_id, title, details, metadata, ip_address)
        VALUES (?, ?, ?, 'TASK_CREATED', ?, ?, ?, ?, ?)
      `, [
        user.id,
        user.full_name,
        user.role,
        taskId,
        isSubmissionRequest ? `Issued Form / File Request: ${title}` : `Dispatched Task: ${title}`,
        `Assigned to ${assignee.title} ${assignee.full_name} (${assignee.department}). Priority: ${priority.toUpperCase()}. Due: ${new Date(deadline).toLocaleString()}.${is_confidential ? ' [🔒 Strictly Confidential to Requester]' : ''}`,
        JSON.stringify({
          taskId,
          assignedTo: assignee.full_name,
          assignedToEmail: assignee.email,
          priority,
          deadline,
          submission_type,
          is_confidential: Boolean(is_confidential),
          form_link: form_link || null,
          groupId: reqGroupId
        }),
        '127.0.0.1'
      ]);

      // Direct Assignment Alert Notification for the Assignee
      await execute(`
        INSERT INTO activity_logs (user_id, user_name, user_role, action_type, task_id, title, details, metadata, ip_address)
        VALUES (?, ?, ?, 'TASK_ASSIGNED', ?, ?, ?, ?, ?)
      `, [
        assignee.id,
        assignee.full_name,
        assignee.role,
        taskId,
        `New Task Directive: ${title}`,
        `Assigned by Dean Prof. Dr. Gehan Safwat. Priority: ${priority.toUpperCase()}. Due: ${new Date(deadline).toLocaleDateString('en-GB')}.`,
        JSON.stringify({ taskId, priority, deadline, assignedBy: user.full_name }),
        '127.0.0.1'
      ]);

      // Phase 3.11: Institutional In-App Notification & Real Email Dispatch
      const isSupervisorTask = (title || '').toLowerCase().includes('supervisor') || (category || '').toLowerCase().includes('supervisor');
      const notifType = isSupervisorTask ? 'supervisor_assignment' : (assignedMembersList.length > 1 ? 'multi_member_assignment' : 'task_dispatch');
      const assignerDisplayName = user.title && user.full_name.toLowerCase().startsWith(user.title.toLowerCase())
        ? user.full_name
        : `${user.title || ''} ${user.full_name}`.trim();

      // 1. Create In-App Notification (Guaranteed delivery in portal)
      await createInAppNotification({
        userId: assignee.id,
        userEmail: assignee.email,
        title: isSupervisorTask ? `Supervisor Appointment: ${title}` : `New Task Directive: ${title}`,
        message: `Assigned by ${assignerDisplayName}. Priority: ${priority.toUpperCase()}. Due: ${new Date(deadline).toLocaleDateString('en-GB')}.`,
        type: notifType,
        relatedTaskId: taskId,
      });

      // 2. Render Template & Enqueue Email
      const emailTpl = isSupervisorTask
        ? renderSupervisorAssignmentTemplate({
            taskTitle: title,
            taskId,
            supervisorName: assignee.full_name,
            projectTitle: title,
            deadline,
          })
        : (assignedMembersList.length > 1
            ? renderMultiMemberAssignmentTemplate({
                taskTitle: title,
                taskId,
                priority,
                deadline,
                assignedByName: user.full_name,
                membersList: assignedMembersList,
              })
            : renderTaskDispatchTemplate({
                taskTitle: title,
                taskId,
                priority,
                deadline,
                assignedByName: user.full_name,
                instructions: description,
              })
          );

      await enqueueNotificationEmail({
        recipientName: assignee.full_name,
        recipientEmail: assignee.email,
        subject: emailTpl.subject,
        bodyHtml: emailTpl.html,
        notificationType: notifType,
        relatedTaskId: taskId,
        idempotencyKey: `task_dispatch_${taskId}_${assignee.id}`,
      });

      const createdTask = await queryFirst('SELECT * FROM tasks WHERE id = ?', [taskId]);
      if (createdTask) createdTasks.push(createdTask);
    }

    await processNotificationQueue({ batchSize: 10 });
    return NextResponse.json({ success: true, task: createdTasks[0], 
      tasks: createdTasks, 
      group_id: reqGroupId, 
      count: createdTasks.length 
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
