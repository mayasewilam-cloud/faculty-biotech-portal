'use client';

import React, { useState } from 'react';
import { FacultyCommittee, Meeting, User } from '@/types';
import {
  Award,
  Calendar,
  CheckCircle2,
  FileText,
  MapPin,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';

interface AccreditationQAViewProps {
  committees: FacultyCommittee[];
  meetings: Meeting[];
  currentUser: User | null;
  onSelfJoinTeam: (team: FacultyCommittee) => void;
  onSelfLeaveTeam: (team: FacultyCommittee) => void;
  onScheduleSession: (team: FacultyCommittee) => void;
  onRecordSessionMoM: (team: FacultyCommittee) => void;
  onOpenInspectMoM: (meeting: Meeting) => void;
  onOpenEditMeeting?: (meeting: Meeting) => void;
  onDeleteMeeting?: (meetingId: number, meetingTitle: string) => void;
}

export const AccreditationQAView: React.FC<AccreditationQAViewProps> = ({
  committees,
  meetings,
  currentUser,
  onSelfJoinTeam,
  onSelfLeaveTeam,
  onScheduleSession,
  onRecordSessionMoM,
  onOpenInspectMoM,
  onOpenEditMeeting,
  onDeleteMeeting,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'accreditation' | 'quality_assurance'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const isDeanOrAdmin =
    currentUser?.role === 'admin' ||
    currentUser?.role === 'dean' ||
    currentUser?.role === 'vice_dean' ||
    [99, 6496, 6591].includes(currentUser?.id || 0);

  const teams = committees.filter(
    (c) => c.category === 'accreditation' || c.category === 'quality_assurance'
  );

  const visibleTeams = teams.filter(
    (t) => categoryFilter === 'all' || t.category === categoryFilter
  );

  const isUserInTeam = (team: FacultyCommittee): boolean => {
    if (!currentUser) return false;
    return (
      team.chair_id === currentUser.id ||
      team.rapporteur_id === currentUser.id ||
      (team.members || []).some((m) => m.user_id === currentUser.id)
    );
  };

  const isUserExplicitMember = (team: FacultyCommittee): boolean => {
    if (!currentUser) return false;
    return (team.members || []).some((m) => m.user_id === currentUser.id);
  };

  const matchTeamForMeeting = (m: Meeting): 'accreditation' | 'quality_assurance' | null => {
    const natTeam = teams.find((t) => t.category === 'accreditation');
    const qatTeam = teams.find((t) => t.category === 'quality_assurance');
    const commId = (m as any).committee_id;
    if (natTeam && commId === natTeam.id) return 'accreditation';
    if (qatTeam && commId === qatTeam.id) return 'quality_assurance';

    const title = (m.title || '').toLowerCase();
    if (title.includes('national accreditation') || title.includes('[nat]')) return 'accreditation';
    if (title.includes('quality assurance') || title.includes('[qat]')) return 'quality_assurance';
    return null;
  };

  const teamSessions = meetings.filter((m) => {
    const teamCat = matchTeamForMeeting(m);
    if (!teamCat) return false;
    if (categoryFilter !== 'all' && teamCat !== categoryFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (m.title || '').toLowerCase().includes(q) ||
      (m.objective || '').toLowerCase().includes(q) ||
      (m.location || '').toLowerCase().includes(q) ||
      (m.chair || '').toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Header & Category Tabs */}
      <div className="glass-card" style={{ padding: '24px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px', marginBottom: '18px' }}>
          <div style={{ maxWidth: '760px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '6px' }}>
              <span style={{ fontSize: '1.4rem' }}>🏅</span>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, margin: 0 }}>
                National Accreditation &amp; Quality Assurance Sessions
              </h3>
              <span style={{
                background: 'rgba(16, 185, 129, 0.14)',
                color: '#10b981',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                fontSize: '0.8rem',
                fontWeight: 800,
                padding: '3px 12px',
                borderRadius: '999px',
              }}>
                {teamSessions.length} Sessions
              </span>
            </div>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
              Dedicated hub for the <strong>National Accreditation Team</strong> and <strong>Quality Assurance Team</strong> to announce, schedule, and record awareness &amp; training sessions for faculty staff and students. Team members can declare their membership immediately below.
            </p>
          </div>
        </div>

        {/* Category Filter + Search */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              className={`btn btn-sm ${categoryFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setCategoryFilter('all')}
              style={{ fontWeight: 700, padding: '7px 14px' }}
            >
              All Teams ({teams.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${categoryFilter === 'accreditation' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setCategoryFilter('accreditation')}
              style={{ fontWeight: 700, padding: '7px 14px' }}
            >
              🏅 National Accreditation Team
            </button>
            <button
              type="button"
              className={`btn btn-sm ${categoryFilter === 'quality_assurance' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setCategoryFilter('quality_assurance')}
              style={{ fontWeight: 700, padding: '7px 14px' }}
            >
              ✅ Quality Assurance Team
            </button>
          </div>

          <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '360px' }}>
            <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '11px' }} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '36px', height: '38px', fontSize: '0.85rem' }}
              placeholder="Search sessions, topics, or presenters..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Team Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))', gap: '20px' }}>
        {visibleTeams.map((team) => {
          const inTeam = isUserInTeam(team);
          const explicitMember = isUserExplicitMember(team);
          const canSchedule = isDeanOrAdmin || inTeam;
          const teamColor = team.color || (team.category === 'accreditation' ? '#2563eb' : '#10b981');

          return (
            <div
              key={team.id}
              className="glass-card"
              style={{
                padding: '22px',
                borderRadius: '16px',
                borderTop: `4px solid ${teamColor}`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '16px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ background: teamColor, color: '#fff', fontWeight: 800, fontSize: '0.8rem', padding: '3px 10px', borderRadius: '6px' }}>
                      {team.code}
                    </span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '3px 10px', borderRadius: '6px', background: 'var(--bg-inset)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                      {team.category === 'accreditation' ? 'NATIONAL ACCREDITATION' : 'QUALITY ASSURANCE'}
                    </span>
                    {inTeam && (
                      <span style={{ background: 'rgba(16, 185, 129, 0.14)', color: '#10b981', fontSize: '0.75rem', fontWeight: 800, padding: '3px 10px', borderRadius: '999px', border: '1px solid rgba(16, 185, 129, 0.35)' }}>
                        ✓ Your Team
                      </span>
                    )}
                  </div>

                  {currentUser && (
                    explicitMember ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => onSelfLeaveTeam(team)}
                        style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '5px' }}
                        title="Remove yourself from this team"
                      >
                        <UserMinus size={14} />
                        <span>Leave Team</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => onSelfJoinTeam(team)}
                        style={{ fontSize: '0.76rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '5px', background: teamColor, borderColor: teamColor }}
                        title="Declare that you are a member of this team"
                      >
                        <UserPlus size={14} />
                        <span>I&apos;m in this Team</span>
                      </button>
                    )
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                  <span style={{ fontSize: '1.6rem' }}>{team.icon || '🏅'}</span>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800, color: 'var(--text-main)' }}>
                      {team.name}
                    </h4>
                    {team.name_ar && (
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                        {team.name_ar}
                      </div>
                    )}
                  </div>
                </div>

                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55, margin: '0 0 14px 0' }}>
                  {team.description}
                </p>

                <div>
                  <div style={{ fontSize: '0.76rem', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 800, marginBottom: '8px' }}>
                    Team Members ({team.members?.length || 0})
                  </div>
                  {(team.members || []).length === 0 ? (
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                      No members declared yet. Click &ldquo;I&apos;m in this Team&rdquo; if you are part of this team.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {(team.members || []).map((m) => (
                        <span
                          key={m.user_id}
                          style={{
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            padding: '4px 10px',
                            borderRadius: '6px',
                            background: 'var(--bg-inset)',
                            border: '1px solid var(--border)',
                            color: 'var(--text-main)',
                          }}
                        >
                          {m.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {canSchedule && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', paddingTop: '14px', borderTop: '1px solid var(--border)' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => onScheduleSession(team)}
                    style={{
                      flex: 1,
                      fontSize: '0.84rem',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      background: 'linear-gradient(135deg, #10b981, #059669)',
                      borderColor: '#059669',
                    }}
                  >
                    <Plus size={15} />
                    <span>📢 Schedule Session to People</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => onRecordSessionMoM(team)}
                    style={{
                      fontSize: '0.84rem',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      color: 'var(--accent-blue)',
                      borderColor: 'rgba(59, 130, 246, 0.35)',
                    }}
                  >
                    <FileText size={15} />
                    <span>Record Session MoM</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Sessions List */}
      <div className="glass-card" style={{ padding: '22px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Award size={18} color="var(--accent-blue)" />
            <h4 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>
              Scheduled &amp; Recorded Sessions ({teamSessions.length})
            </h4>
          </div>
        </div>

        {teamSessions.length === 0 ? (
          <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            No National Accreditation or Quality Assurance sessions recorded yet for this category.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '16px' }}>
            {teamSessions.map((session) => {
              const cat = matchTeamForMeeting(session);
              const isQA = cat === 'quality_assurance';
              const badgeColor = isQA ? '#10b981' : '#2563eb';
              return (
                <div
                  key={session.id}
                  style={{
                    padding: '16px',
                    borderRadius: '12px',
                    background: 'var(--bg-inset)',
                    border: '1px solid var(--border)',
                    borderLeft: `4px solid ${badgeColor}`,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '2px 8px', borderRadius: '999px', background: isQA ? 'rgba(16,185,129,0.14)' : 'rgba(37,99,235,0.14)', color: badgeColor }}>
                        {isQA ? '✅ Quality Assurance' : '🏅 National Accreditation'}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                        {session.date ? new Date(session.date).toLocaleDateString() : 'TBD'}
                      </span>
                    </div>

                    <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '4px' }}>
                      {session.title}
                    </div>
                    {session.objective && (
                      <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '0 0 8px 0', lineHeight: 1.45 }}>
                        {session.objective}
                      </p>
                    )}

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <MapPin size={13} /> {session.location}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <UserCheck size={13} /> {session.chair}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', paddingTop: '10px', borderTop: '1px solid var(--border)' }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => onOpenInspectMoM(session)}
                      style={{ flex: 1, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
                    >
                      <FileText size={14} />
                      <span>View Session / MoM</span>
                    </button>
                    {(isDeanOrAdmin || session.created_by_id === currentUser?.id) && onOpenEditMeeting && (
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => onOpenEditMeeting(session)}
                        style={{ fontWeight: 700 }}
                      >
                        Edit
                      </button>
                    )}
                    {(isDeanOrAdmin || session.created_by_id === currentUser?.id) && onDeleteMeeting && (
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => onDeleteMeeting(session.id, session.title)}
                        style={{ color: 'var(--status-overdue)', borderColor: 'var(--status-overdue-border)', padding: '6px 10px' }}
                        title="Delete Session"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
