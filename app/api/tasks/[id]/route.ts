import { parseAssignedMembers, isUserAssignedToTask } from '@/lib/taskFilters';
import { isNameMatchingStaff, resolveStaffMember } from '@/lib/staff_matcher';
import { NextResponse } from 'next/server';
import { queryAll, queryFirst, execute } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { renderRevisionRequestTemplate, renderDeanApprovalTemplate } from '@/lib/email';
import { createInAppNotification, enqueueNotificationEmail, processNotificationQueue } from '@/lib/notifications';

// PATCH /api/tasks/[id]: Updates task status, completion notes, or dean acknowledgment
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const taskId = parseInt(id, 10);

    const existingTask = await queryFirst(`
      SELECT t.*, u.full_name as assignee_name, u.title as assignee_title, u.email as assignee_email
      FROM tasks t
      LEFT JOIN users u ON t.assigned_to_id = u.id
      WHERE t.id = ?
    `, [taskId]) as any;

    if (!existingTask) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    const body = await req.json();
    const isDeanOrAdmin = user.role === 'admin' || user.id === 99 || user.id === 6496 || user.id === 6591 || user.role === 'dean' || user.role === 'vice_dean' || user.role === 'dept_head';
    const isAssignee = existingTask.assigned_to_id === user.id || isUserAssignedToTask(existingTask, user);
    const isCreator = existingTask.assigned_by_id === user.id;
    const isTaskOwner =
      existingTask.task_owner_id === user.id ||
      (existingTask.task_owner_name ? isNameMatchingStaff(existingTask.task_owner_name, user) : false);

    if (!isDeanOrAdmin && !isAssignee && !isCreator && !isTaskOwner) {
      return NextResponse.json({ error: 'You do not have permission to modify this task' }, { status: 403 });
    }

    // ── Member Self-Removal ("Leave Task") ──
    if (body.action === 'leave_task' || body.remove_self === true) {
      const currentMembers = parseAssignedMembers(existingTask.assigned_members);
      const remainingMembers = currentMembers.filter(
        (m: string) => !isNameMatchingStaff(m, user)
      );
      const serializedRemaining = JSON.stringify(remainingMembers);

      if (existingTask.group_id) {
        const siblings = await queryAll('SELECT id, assigned_to_id FROM tasks WHERE group_id = ?', [existingTask.group_id]);
        await execute('UPDATE tasks SET assigned_members = ?, updated_at = CURRENT_TIMESTAMP WHERE group_id = ?', [
          serializedRemaining,
          existingTask.group_id,
        ]);

        if (existingTask.assigned_to_id === user.id) {
          if (siblings.length > 1) {
            await execute('DELETE FROM tasks WHERE id = ?', [taskId]);
          } else {
            const nextName = remainingMembers[0];
            const allUsers = nextName ? await queryAll('SELECT id, full_name, email FROM users') : [];
            const nextStaff = nextName ? resolveStaffMember(nextName, allUsers) : null;
            const fallbackId = nextStaff?.id || existingTask.task_owner_id || existingTask.assigned_by_id || 6496;
            await execute(
              'UPDATE tasks SET assigned_to_id = ?, assigned_members = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
              [fallbackId, serializedRemaining, taskId]
            );
          }
        }
      } else {
        if (existingTask.assigned_to_id === user.id) {
          const nextName = remainingMembers[0];
          const allUsers = nextName ? await queryAll('SELECT id, full_name, email FROM users') : [];
          const nextStaff = nextName ? resolveStaffMember(nextName, allUsers) : null;
          const fallbackId = nextStaff?.id || existingTask.task_owner_id || existingTask.assigned_by_id || 6496;
          await execute(
            'UPDATE tasks SET assigned_to_id = ?, assigned_members = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [fallbackId, serializedRemaining, taskId]
          );
        } else {
          await execute(
            'UPDATE tasks SET assigned_members = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [serializedRemaining, taskId]
          );
        }
      }

      await execute(
        `INSERT INTO activity_logs (user_id, user_name, user_role, action_type, task_id, title, details, metadata, ip_address)
         VALUES (?, ?, ?, 'MEMBER_LEFT_TASK', ?, ?, ?, ?, '127.0.0.1')`,
        [
          user.id,
          user.full_name,
          user.role,
          taskId,
          `${user.title || ''} ${user.full_name} removed themselves from task`,
          `Member stepped off task "${existingTask.title}". Remaining members: ${remainingMembers.length > 0 ? remainingMembers.join(', ') : 'None (returned to owner/creator)'}.`,
          JSON.stringify({ removedUserId: user.id, remainingMembers }),
        ]
      );

      return NextResponse.json({
        success: true,
        removedSelf: true,
        remainingMembers,
        message: 'You have removed yourself from this task.',
      });
    }

    // Assignee updates status, deadline, notes, or uploads deliverable file (unless updating assigned_members, which falls through to team/leader handler)
    if (isAssignee && !isDeanOrAdmin && !isCreator && !isTaskOwner && body.assigned_members === undefined) {
      const { status, deadline, due_time, completion_notes, completion_url, drive_link, action_plan, attachment_name, attachment_type, attachment_size, attachment_url } = body;

      if (!status && !deadline && due_time === undefined) {
        return NextResponse.json({ error: 'Status or due date update is required' }, { status: 400 });
      }

      const nextStatus = status || existingTask.status;
      const completedAt = nextStatus === 'done' ? (existingTask.completed_at || new Date().toISOString()) : null;

      await execute(`
        UPDATE tasks
        SET 
          status = COALESCE(?, status),
          deadline = COALESCE(?, deadline),
          due_time = COALESCE(?, due_time),
          completion_notes = COALESCE(?, completion_notes),
          completion_url = COALESCE(?, completion_url),
          drive_link = COALESCE(?, drive_link),
          action_plan = COALESCE(?, action_plan),
          attachment_name = COALESCE(?, attachment_name),
          attachment_type = COALESCE(?, attachment_type),
          attachment_size = COALESCE(?, attachment_size),
          attachment_url = COALESCE(?, attachment_url),
          completed_at = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [
        status || null,
        deadline || null,
        due_time !== undefined ? due_time : null,
        completion_notes || null, 
        completion_url || null, 
        drive_link || null,
        action_plan || null,
        attachment_name || null,
        attachment_type || null,
        attachment_size ? Number(attachment_size) : null,
        attachment_url || null,
        completedAt, 
        taskId
      ]);

      // Sync deadline across all team members in the same group_id if requested
      if (deadline && existingTask.group_id && body.sync_group_deadline !== false) {
        await execute(
          'UPDATE tasks SET deadline = ?, due_time = COALESCE(?, due_time), updated_at = CURRENT_TIMESTAMP WHERE group_id = ?',
          [deadline, due_time !== undefined ? due_time : null, existingTask.group_id]
        );
      }

      // Audit Log Entry
      const deadlineChanged = Boolean(deadline && deadline !== existingTask.deadline);
      const actionType = deadlineChanged && !status ? 'DEADLINE_UPDATED' : (nextStatus === 'done' ? 'TASK_COMPLETED' : 'TASK_STATUS_UPDATED');
      const logTitle = deadlineChanged && !status
        ? `${user.title} ${user.full_name} updated task due date`
        : nextStatus === 'done' 
          ? `${user.title} ${user.full_name} marked task as DONE`
          : `${user.title} ${user.full_name} updated status to ${nextStatus.replace('_', ' ').toUpperCase()}`;

      const logDetails = deadlineChanged
        ? `Due date updated to ${new Date(deadline).toLocaleDateString()}${completion_notes ? ` | Note: "${completion_notes}"` : ''}`
        : completion_notes 
          ? `Work Description / Note: "${completion_notes}"`
          : `Status transitioned from ${existingTask.status} to ${nextStatus}`;

      await execute(`
        INSERT INTO activity_logs (user_id, user_name, user_role, action_type, task_id, title, details, metadata, ip_address)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        user.id,
        user.full_name,
        user.role,
        actionType,
        taskId,
        logTitle,
        logDetails,
        JSON.stringify({
          previousStatus: existingTask.status,
          newStatus: status,
          completionNotes: completion_notes || '',
          completionUrl: completion_url || '',
          timestamp: new Date().toISOString()
        }),
        '127.0.0.1'
      ]);
    } else {
      // Dean actions: Acknowledge, Request Revision, Edit details, or Force Status change
      if (body.action === 'request_revision') {
        body.status = 'revision_requested';
        body.dean_feedback = body.revision_feedback || body.dean_feedback || 'Please update and resubmit.';
        body.dean_acknowledged = 0;
      }

      const { status, dean_feedback, dean_acknowledged, completion_notes, title, description, priority, deadline } = body;

      let updates: string[] = [];
      let updateParams: any[] = [];

      if (status !== undefined) {
        updates.push('status = ?');
        updateParams.push(status);
        if (status === 'done' && !existingTask.completed_at) {
          updates.push('completed_at = CURRENT_TIMESTAMP');
        }
      }

      if (completion_notes !== undefined) {
        updates.push('completion_notes = ?');
        updateParams.push(completion_notes);
      }

      if (dean_feedback !== undefined) {
        updates.push('dean_feedback = ?');
        updateParams.push(dean_feedback);
      }

      if (dean_acknowledged !== undefined) {
        updates.push('dean_acknowledged = ?');
        updateParams.push(dean_acknowledged ? 1 : 0);
      }

      if (title !== undefined) {
        updates.push('title = ?');
        updateParams.push(title);
      }

      if (description !== undefined) {
        updates.push('description = ?');
        updateParams.push(description);
      }

      if (priority !== undefined) {
        updates.push('priority = ?');
        updateParams.push(priority);
      }

      if (deadline !== undefined) {
        updates.push('deadline = ?');
        updateParams.push(deadline);
      }

      if (body.attachment_name !== undefined) {
        updates.push('attachment_name = ?');
        updateParams.push(body.attachment_name);
      }

      if (body.attachment_url !== undefined) {
        updates.push('attachment_url = ?');
        updateParams.push(body.attachment_url);
      }

      if (body.attachment_type !== undefined) {
        updates.push('attachment_type = ?');
        updateParams.push(body.attachment_type);
      }

      if (body.attachment_size !== undefined) {
        updates.push('attachment_size = ?');
        updateParams.push(body.attachment_size ? Number(body.attachment_size) : null);
      }

      if (body.completion_url !== undefined) {
        updates.push('completion_url = ?');
        updateParams.push(body.completion_url);
      }

      if (body.drive_link !== undefined) {
        updates.push('drive_link = ?');
        updateParams.push(body.drive_link);
      }

      if (body.action_plan !== undefined) {
        updates.push('action_plan = ?');
        updateParams.push(body.action_plan);
      }

      if (body.google_form_url !== undefined) {
        updates.push('google_form_url = ?');
        updateParams.push(body.google_form_url);
      }

      if (body.assigned_members !== undefined) {
        updates.push('assigned_members = ?');
        const membersVal = Array.isArray(body.assigned_members)
          ? JSON.stringify(body.assigned_members)
          : String(body.assigned_members);
        updateParams.push(membersVal);

        if (existingTask.group_id) {
          await execute(
            'UPDATE tasks SET assigned_members = ?, updated_at = CURRENT_TIMESTAMP WHERE group_id = ?',
            [membersVal, existingTask.group_id]
          );
        }
      }

      if (body.category !== undefined) {
        updates.push('category = ?');
        updateParams.push(body.category);
      }

      updates.push('updated_at = CURRENT_TIMESTAMP');
      updateParams.push(taskId);

      await execute(`
        UPDATE tasks
        SET ${updates.join(', ')}
        WHERE id = ?
      `, updateParams);

      if (deadline !== undefined && existingTask.group_id && body.sync_group_deadline !== false) {
        await execute(
          'UPDATE tasks SET deadline = ?, updated_at = CURRENT_TIMESTAMP WHERE group_id = ?',
          [deadline, existingTask.group_id]
        );
      }

      // Audit Log for Dean action
      let actionType = 'TASK_UPDATED';
      let logTitle = `Dean's Office updated task #${taskId}`;
      let logDetails = `Task: ${existingTask.title}`;

      if (dean_acknowledged === 1 || dean_acknowledged === true) {
        actionType = 'TASK_ACKNOWLEDGED';
        logTitle = `Dean's Office Acknowledged Task Completion`;
        logDetails = `Dean verified and approved the submission from ${existingTask.assignee_title} ${existingTask.assignee_name}.`;
      } else if (status === 'revision_requested') {
        actionType = 'REVISION_REQUESTED';
        logTitle = `Dean's Office Requested Revision`;
        logDetails = `Feedback to faculty: "${dean_feedback || 'Please update and resubmit.'}"`;
      }

      await execute(`
        INSERT INTO activity_logs (user_id, user_name, user_role, action_type, task_id, title, details, metadata, ip_address)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        user.id,
        user.full_name,
        user.role,
        actionType,
        taskId,
        logTitle,
        logDetails,
        JSON.stringify(body),
        '127.0.0.1'
      ]);
    }

    const updatedTask = await queryFirst(`
      SELECT 
        t.*,
        assignee.full_name as assignee_name,
        assignee.title as assignee_title,
        assignee.email as assignee_email,
        assignee.role as assignee_role,
        assignee.department as assignee_department,
        assignee.avatar as assignee_avatar,
        creator.full_name as creator_name,
        creator.title as creator_title
      FROM tasks t
      LEFT JOIN users assignee ON t.assigned_to_id = assignee.id
      LEFT JOIN users creator ON t.assigned_by_id = creator.id
      WHERE t.id = ?
    `, [taskId]);

    return NextResponse.json({ success: true, task: updatedTask });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/tasks/[id]: Delete task (Dean, Vice Dean, or Task Creator)
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const taskId = parseInt(id, 10);
    if (!taskId || isNaN(taskId)) {
      return NextResponse.json({ error: 'Invalid Task ID' }, { status: 400 });
    }

    const existingTask = await queryFirst('SELECT * FROM tasks WHERE id = ?', [taskId]);
    if (!existingTask) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    const isAuthorized = 
      user.role === 'admin' || 
      user.id === 99 || 
      user.id === 6496 || 
      user.id === 6591 || 
      user.role === 'dean' || 
      user.role === 'vice_dean' || 
      existingTask.assigned_by_id === user.id ||
      existingTask.task_owner_id === user.id ||
      existingTask.assigned_to_id === user.id;

    if (!isAuthorized) {
      return NextResponse.json({ error: 'Permission denied. Only leadership, task owner, or task creator can remove tasks.' }, { status: 403 });
    }

    await execute('DELETE FROM tasks WHERE id = ?', [taskId]);

    try {
      await execute(`
        INSERT INTO activity_logs (user_id, user_name, user_role, action_type, task_id, title, details, ip_address)
        VALUES (?, ?, ?, 'TASK_DELETED', ?, ?, ?, '127.0.0.1')
      `, [
        user.id,
        user.full_name,
        user.role,
        taskId,
        `Task Deleted: #${taskId}`,
        `${user.title || ''} ${user.full_name} deleted task "${existingTask.title}".`
      ]);
    } catch (e) {
      console.warn('Task delete log error:', e);
    }

    return NextResponse.json({ success: true, message: `Task #${taskId} deleted` });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
