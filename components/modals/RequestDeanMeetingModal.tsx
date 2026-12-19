'use client';

import React, { useState, useEffect } from 'react';
import { User, Hat, FacultyCommittee, DeanAvailabilitySlot, MeetingTimeOption, Task } from '@/types';
import { isDeanOrAdmin, formatStaffDisplayName } from '@/lib/permissions';
import { X, Clock, Send, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';

interface RequestDeanMeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  staff: any[];
  hats: Hat[];
  committees: FacultyCommittee[];
  deanSlots: DeanAvailabilitySlot[];
  onMeetingRequested: (newMeeting: any) => void;
  task?: Task | null;
  tasks?: Task[];
}

export const RequestDeanMeetingModal: React.FC<RequestDeanMeetingModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  staff,
  committees,
  deanSlots,
  onMeetingRequested,
  task,
  tasks = [],
}) => {
  const [title, setTitle] = useState('');
  const [purposeCategory, setPurposeCategory] = useState<string>('general');
  const [committeeId, setCommitteeId] = useState('');
  const [isTaskRelated, setIsTaskRelated] = useState<boolean>(Boolean(task));
  const [linkedTaskId, setLinkedTaskId] = useState<string>(task ? String(task.id) : '');
  const [selectedStaffIds, setSelectedStaffIds] = useState<number[]>(currentUser ? [currentUser.id] : [6496]);
  const [briefingNotes, setBriefingNotes] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const location = "Dean's Office (Building A, Room 301)";
  const coordinatorId = 5001; // Ms. Asmaa Abdelhamid (asaleh@msa.edu.eg)

  useEffect(() => {
    if (task && isOpen) {
      setTitle(`Task Discussion: ${task.title}`);
      if (task.committee_id) setCommitteeId(String(task.committee_id));
      setBriefingNotes(`Requesting meeting with Prof. Dr. Gehan Safwat regarding "${task.title}".`);
    }
  }, [task, isOpen]);

  const activeDeanSlots = deanSlots.filter((s) => s.is_active);

  const getDateOffset = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  };

  const [opt1Date, setOpt1Date] = useState(getDateOffset(2));
  const [opt1Time, setOpt1Time] = useState(
    activeDeanSlots[0] ? `${activeDeanSlots[0].start_time} - ${activeDeanSlots[0].end_time}` : '10:00 AM - 11:00 AM'
  );
  const [opt2Date, setOpt2Date] = useState(getDateOffset(4));
  const [opt2Time, setOpt2Time] = useState(
    activeDeanSlots[1] ? `${activeDeanSlots[1].start_time} - ${activeDeanSlots[1].end_time}` : '12:00 PM - 01:00 PM'
  );
  const [opt3Date, setOpt3Date] = useState(getDateOffset(6));
  const [opt3Time, setOpt3Time] = useState(
    activeDeanSlots[2] ? `${activeDeanSlots[2].start_time} - ${activeDeanSlots[2].end_time}` : '02:00 PM - 03:00 PM'
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDean =
    currentUser?.id === 6496 ||
    currentUser?.email?.toLowerCase() === 'gehan.safwat@msa.edu.eg';

  if (!isOpen) return null;

  const handleToggleStaff = (id: number) => {
    setSelectedStaffIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a meeting subject.');
      return;
    }

    if (!isDean) {
      const keys = [`${opt1Date}_${opt1Time}`, `${opt2Date}_${opt2Time}`, `${opt3Date}_${opt3Time}`];
      if (new Set(keys).size < 3) {
        setError('Please choose 3 different date & time options.');
        return;
      }
    }

    try {
      setLoading(true);
      setError(null);

      const time_options: MeetingTimeOption[] = [
        { id: 'opt-1', label: 'Option 1', date: opt1Date, time_slot: opt1Time, location },
        { id: 'opt-2', label: 'Option 2', date: opt2Date, time_slot: opt2Time, location },
        { id: 'opt-3', label: 'Option 3', date: opt3Date, time_slot: opt3Time, location },
      ];

      const attendees = selectedStaffIds.map((id) => {
        const u = staff.find((s) => s.id === id);
        return {
          user_id: id,
          name: u ? formatStaffDisplayName(u.title, u.full_name) : `Staff #${id}`,
          email: u?.email || '',
          role: id === 6496 ? 'Dean' : id === currentUser?.id ? 'Requester' : 'Participant',
          department: u?.department || 'Academic Staff',
          attended: true,
        };
      });

      if (!attendees.some((a) => a.user_id === 6496)) {
        attendees.push({
          user_id: 6496,
          name: 'Prof. Dr. Gehan Safwat',
          email: 'gehan.safwat@msa.edu.eg',
          role: 'Dean',
          department: 'Faculty Leadership',
          attended: true,
        });
      }

      const selectedCommittee = committeeId ? committees.find((c) => c.id === Number(committeeId)) : null;
      const selectedTaskObj = isTaskRelated && linkedTaskId ? tasks.find((t) => t.id === Number(linkedTaskId)) : null;

      const payload = {
        title: title.trim(),
        type: purposeCategory === 'presidential' ? 'presidential_delegation' : selectedCommittee ? 'committee' : 'departmental',
        purpose_category: purposeCategory,
        committee_id: selectedCommittee ? selectedCommittee.id : null,
        committee_name: selectedCommittee ? selectedCommittee.name : null,
        task_id: selectedTaskObj ? selectedTaskObj.id : null,
        task_title: selectedTaskObj ? selectedTaskObj.title : null,
        date: opt1Date,
        location,
        chair: 'Prof. Dr. Gehan Safwat (Dean)',
        rapporteur: currentUser ? formatStaffDisplayName(currentUser.title, currentUser.full_name) : '',
        objective: briefingNotes.trim() || (selectedTaskObj
          ? `Task-related meeting with Prof. Dr. Gehan Safwat regarding "${selectedTaskObj.title}"`
          : `Meeting with Prof. Dr. Gehan Safwat regarding ${title.trim()}`),
        attendees,
        agenda: [
          `1. Discussion led by ${currentUser?.full_name || 'Requester'}`,
          '2. Dean review & guidance',
          '3. Action items',
        ],
        minutes_body: '',
        decisions: [],
        action_items: [],
        time_options,
        is_dean_request: !isDean,
        coordinator_id: coordinatorId,
        coordinator_name: 'Ms. Asmaa Abdelhamid',
        status: isDean ? 'approved' : 'pending_dean_approval',
      };

      const res = await fetch('/api/meetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to submit meeting request');
      }

      const json = await res.json();
      onMeetingRequested(json.meeting);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error submitting meeting request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(8px)',
        zIndex: 1100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        className="glass-card modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '640px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          border: '1px solid var(--border)',
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: '16px',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-inset)',
          }}
        >
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
              {isDean ? 'Schedule Meeting (Dean)' : 'Request Meeting with Prof. Dr. Gehan'}
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '3px 0 0 0' }}>
              {isDean
                ? 'Choose a date and time for this meeting.'
                : 'Propose 3 timings. Ms. Asmaa Abdelhamid (asaleh@msa.edu.eg) will confirm one and notify both you and Prof. Gehan.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ overflowY: 'auto', flex: 1, padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {error && (
            <div style={{ padding: '10px 14px', borderRadius: '8px', background: 'var(--status-overdue-bg)', border: '1px solid var(--status-overdue-border)', color: 'var(--status-overdue)', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Subject, 5 Simple Purpose Choices & Brief Note */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
            <div>
              <label className="form-label" style={{ fontWeight: 700, fontSize: '0.82rem' }}>Meeting Subject *</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Lab Equipment Budget or Curriculum Review"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="form-label" style={{ fontWeight: 700, fontSize: '0.82rem' }}>Purpose *</label>
              <select
                className="form-select"
                value={purposeCategory}
                onChange={(e) => {
                  setPurposeCategory(e.target.value);
                  if (e.target.value === 'task_related') {
                    setIsTaskRelated(true);
                  }
                }}
              >
                <option value="task_related">Task-Related Discussion</option>
                <option value="general">General Consultation</option>
                <option value="presidential">Presidential Delegation</option>
                <option value="committee">Committee Alignment</option>
                <option value="accreditation">Accreditation &amp; QA</option>
                <option value="research_labs">Research &amp; Labs</option>
              </select>
            </div>
          </div>

          <div>
            <label className="form-label" style={{ fontWeight: 700, fontSize: '0.82rem' }}>Brief Note (Optional)</label>
            <textarea
              className="form-input"
              rows={2}
              placeholder="Short summary of what you want to discuss..."
              value={briefingNotes}
              onChange={(e) => setBriefingNotes(e.target.value)}
              style={{ resize: 'vertical' }}
            />
          </div>

          {/* Related Task Picker (shown cleanly when Purpose is Task-Related Discussion) */}
          {(purposeCategory === 'task_related' || isTaskRelated) && (
            <div style={{ padding: '10px 12px', borderRadius: '10px', background: 'var(--bg-inset)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label className="form-label" style={{ margin: 0, fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Related Task (Optional)
              </label>
              {tasks.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  No assigned tasks found on your account. You can still describe the topic in the subject above.
                </div>
              ) : (
                <select
                  className="form-select"
                  value={linkedTaskId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLinkedTaskId(val);
                    const t = tasks.find((x) => x.id === Number(val));
                    if (t && !title.trim()) {
                      setTitle(`Task Discussion: ${t.title}`);
                    }
                  }}
                >
                  <option value="">-- Select Related Task --</option>
                  {Array.from(new Map(tasks.map((t) => [t.id, t])).values()).map((t) => (
                    <option key={t.id} value={t.id}>
                      #{t.tr || t.id} (ID {t.id}) — {t.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* 2. Time Options */}
          {isDean ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', padding: '14px', borderRadius: '12px', background: 'var(--bg-inset)', border: '1px solid var(--border)' }}>
              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700 }}>Date *</label>
                <input type="date" className="form-input" value={opt1Date} onChange={(e) => setOpt1Date(e.target.value)} required />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700 }}>Time *</label>
                <input type="text" className="form-input" value={opt1Time} onChange={(e) => setOpt1Time(e.target.value)} placeholder="10:00 AM - 11:00 AM" required />
              </div>
            </div>
          ) : (
            <div style={{ padding: '14px', borderRadius: '12px', background: 'var(--bg-inset)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-main)' }}>
                <Clock size={16} color="var(--accent-blue)" />
                <span>3 Preferred Dates &amp; Times *</span>
              </div>

              {[
                { label: 'Option 1', d: opt1Date, setD: setOpt1Date, t: opt1Time, setT: setOpt1Time },
                { label: 'Option 2', d: opt2Date, setD: setOpt2Date, t: opt2Time, setT: setOpt2Time },
                { label: 'Option 3', d: opt3Date, setD: setOpt3Date, t: opt3Time, setT: setOpt3Time },
              ].map((opt, idx) => (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '85px 1fr 1fr', gap: '8px', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-secondary)' }}>{opt.label}</span>
                  <input type="date" className="form-input" value={opt.d} onChange={(e) => opt.setD(e.target.value)} required />
                  <input type="text" className="form-input" value={opt.t} onChange={(e) => opt.setT(e.target.value)} placeholder="e.g. 11:00 AM - 12:00 PM" required />
                </div>
              ))}
            </div>
          )}

          {/* 3. Optional Extra Settings (Collapsed by default) */}
          <div style={{ border: '1px solid var(--border)', borderRadius: '10px', overflow: 'hidden' }}>
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              style={{
                width: '100%',
                padding: '10px 14px',
                background: 'var(--bg-inset)',
                border: 'none',
                color: 'var(--text-secondary)',
                fontSize: '0.8rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
              }}
            >
              <span>Optional: Link Committee &amp; Extra Attendees</span>
              {showAdvanced ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showAdvanced && (
              <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label className="form-label" style={{ fontSize: '0.78rem', fontWeight: 700 }}>Linked Committee</label>
                  <select className="form-select" value={committeeId} onChange={(e) => setCommitteeId(e.target.value)}>
                    <option value="">-- None --</option>
                    {committees.filter((c) => c.code !== 'QAAC').map((c) => (
                      <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="form-label" style={{ fontSize: '0.78rem', fontWeight: 700 }}>Add Other Participants ({selectedStaffIds.length} selected)</label>
                  <div style={{ maxHeight: '140px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '8px', padding: '8px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '6px' }}>
                    {staff.map((member) => {
                      const isSelected = selectedStaffIds.includes(member.id);
                      return (
                        <label key={member.id} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', cursor: 'pointer' }}>
                          <input type="checkbox" checked={isSelected} onChange={() => handleToggleStaff(member.id)} />
                          <span>{formatStaffDisplayName(member.title, member.full_name)}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div style={{ paddingTop: '12px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{
                background: 'linear-gradient(135deg, #8b5cf6, #6366f1)',
                borderColor: '#7c3aed',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 18px',
              }}
            >
              <Send size={15} />
              <span>{loading ? 'Sending...' : isDean ? 'Confirm Meeting' : 'Send Request to Ms. Asmaa'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
