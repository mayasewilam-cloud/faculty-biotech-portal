'use client';

import React, { useState } from 'react';
import { FacultyCommittee, Meeting, User, Task } from '@/types';
import { isDeanOrAdmin as checkDeanOrAdmin, isUserInCommittee as checkUserInCommittee } from '@/lib/permissions';
import { CommitteeImportModal } from '@/components/modals/CommitteeImportModal';
import { Upload } from 'lucide-react';
import {
  Building2,
  Plus,
  Search,
  Shield,
  Edit2,
  Trash2,
  UserPlus,
  Check,
  FileText,
  Calendar,
  X,
  Users,
} from 'lucide-react';

interface CommitteesViewProps {
  committees: FacultyCommittee[];
  currentUser: User | null;
  tasks?: Task[];
  meetings?: Meeting[];
  onOpenInspectMoM?: (meeting: Meeting) => void;
  onOpenCreateCommittee: (defaultCategory?: FacultyCommittee['category']) => void;
  onOpenEditCommittee: (committee: FacultyCommittee) => void;
  onDeleteCommittee: (committeeId: number, committeeName: string) => void;
  onOpenAddMember: (committee: FacultyCommittee) => void;
  onRemoveMember: (committeeId: number, userId: number, userName: string, committeeName: string) => void;
  onViewCommitteeMeetings: (committeeName: string) => void;
  onScheduleCommitteeMeeting: (committee: FacultyCommittee) => void;
  onScheduleMeetingWithDean?: (committee: FacultyCommittee) => void;
  onScheduleInformationSession?: (committee: FacultyCommittee) => void;
  onRecordCommitteeMoM?: (committee: FacultyCommittee) => void;
  onOpenCreateCommitteeTask?: (committee: FacultyCommittee) => void;
  onViewCommitteeTasks?: (committeeId: number) => void;
  onSelfJoinCommittee?: (committee: FacultyCommittee) => void;
  onSelfLeaveCommittee?: (committee: FacultyCommittee) => void;
}

export const CommitteesView: React.FC<CommitteesViewProps> = ({
  committees,
  currentUser,
  tasks = [],
  meetings = [],
  onOpenInspectMoM,
  onOpenCreateCommittee,
  onOpenEditCommittee,
  onDeleteCommittee,
  onOpenAddMember,
  onRemoveMember,
  onViewCommitteeMeetings,
  onScheduleCommitteeMeeting,
  onScheduleMeetingWithDean,
  onScheduleInformationSession,
  onRecordCommitteeMoM,
  onOpenCreateCommitteeTask,
  onViewCommitteeTasks,
  onSelfJoinCommittee,
  onSelfLeaveCommittee,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'standing' | 'statutory' | 'council' | 'delegation'>('all');
  const [committeeToDelete, setCommitteeToDelete] = useState<{ id: number; name: string } | null>(null);
  const [selectedCommitteeForRecords, setSelectedCommitteeForRecords] = useState<FacultyCommittee | null>(null);
  const [committeeMeetingsTab, setCommitteeMeetingsTab] = useState<'upcoming' | 'past' | 'records'>('records');
  const [expandedCommitteeIds, setExpandedCommitteeIds] = useState<Record<number, boolean>>({});

  const isDeanOrAdmin = checkDeanOrAdmin(currentUser);

  const isUserInCommittee = (comm: FacultyCommittee): boolean => checkUserInCommittee(currentUser, comm);

  const visibleCommittees = committees.filter(
    c => c.category !== 'accreditation' && c.category !== 'quality_assurance' && c.code !== 'QAAC'
  );

  const standingCount = visibleCommittees.filter(c => c.category === 'standing').length;
  const statutoryCount = visibleCommittees.filter(c => c.category === 'statutory').length;
  const councilCount = visibleCommittees.filter(c => c.category === 'council').length;
  const delegationCount = visibleCommittees.filter(c => c.category === 'delegation').length;

  const filteredCommittees = visibleCommittees.filter(c => {
    if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      (c.name_ar && c.name_ar.toLowerCase().includes(q)) ||
      c.code.toLowerCase().includes(q) ||
      c.chair_name.toLowerCase().includes(q) ||
      (c.decree_ref && c.decree_ref.toLowerCase().includes(q)) ||
      c.members?.some(m => m.name.toLowerCase().includes(q))
    );
  });

  return (
    <div>
      {/* Intro Header Card */}
      <div className="glass-card" style={{ padding: '24px', marginBottom: '24px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', right: '-10px', top: '-20px', fontSize: '110px', opacity: 0.04, pointerEvents: 'none', userSelect: 'none' }}>
          
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
          <div style={{ maxWidth: '780px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '1.4rem' }}></span>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
                Official Faculty Standing Committees (لجان الكلية الرسمية)
              </h3>
              <span style={{
                background: 'rgba(59, 130, 246, 0.15)',
                color: 'var(--status-progress)',
                border: '1px solid rgba(59, 130, 246, 0.35)',
                fontSize: '0.85rem',
                fontWeight: 800,
                padding: '3px 12px',
                borderRadius: '999px',
              }}>
                {visibleCommittees.length} Committees
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>

            {isDeanOrAdmin && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsImportModalOpen(true)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    fontWeight: 700,
                    padding: '9px 15px',
                    fontSize: '0.85rem',
                    color: '#10b981',
                    borderColor: 'rgba(16, 185, 129, 0.4)',
                  }}
                  title="Import committees and appointed members from CSV or Excel"
                >
                  <Upload size={15} />
                  <span>Import File / CSV</span>
                </button>
            )}

            {isDeanOrAdmin && (
              <>
                <button
                  className="btn btn-secondary"
                  onClick={() => onOpenCreateCommittee('delegation')}
                  style={{
                    padding: '9px 15px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    fontSize: '0.85rem',
                    color: '#a855f7',
                    borderColor: 'rgba(168, 85, 247, 0.4)',
                    backgroundColor: 'rgba(168, 85, 247, 0.08)',
                  }}
                  title="Add a Presidential Delegation team for a specific topic"
                >
                  <span>Add Delegation Team</span>
                </button>

                <button
                  className="btn btn-primary"
                  onClick={() => onOpenCreateCommittee('standing')}
                  style={{
                    padding: '9px 16px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '0.85rem'
                  }}
                  title="Add a committee if it is not listed"
                >
                  <Plus size={16} />
                  <span>Add Committee</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Search Bar & Category Filters */}
        <div style={{ marginTop: '20px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '14px' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: '420px', minWidth: '260px' }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '11px' }} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '38px', height: '38px', fontSize: '0.85rem' }}
              placeholder="Search committees, decrees, or faculty members..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                style={{ position: 'absolute', right: '10px', top: '9px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.85rem' }}
              >
                ✕
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            <button
              type="button"
              className={`btn btn-sm ${categoryFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setCategoryFilter('all')}
              style={{ fontSize: '0.785rem', padding: '6px 14px' }}
            >
              All Committees ({visibleCommittees.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${categoryFilter === 'standing' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setCategoryFilter('standing')}
              style={{ fontSize: '0.785rem', padding: '6px 14px' }}
            >
              Standing ({standingCount})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${categoryFilter === 'statutory' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setCategoryFilter('statutory')}
              style={{ fontSize: '0.785rem', padding: '6px 14px' }}
            >
              Statutory Boards ({statutoryCount})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${categoryFilter === 'council' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setCategoryFilter('council')}
              style={{ fontSize: '0.785rem', padding: '6px 14px' }}
            >
              Councils ({councilCount})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${categoryFilter === 'delegation' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setCategoryFilter('delegation')}
              style={{ fontSize: '0.785rem', padding: '6px 14px' }}
            >
              Presidential Delegations ({delegationCount})
            </button>
          </div>
        </div>
      </div>

      {/* Committees Grid */}
      {filteredCommittees.length === 0 ? (
        <div className="glass-card" style={{ padding: '48px', textAlign: 'center' }}>
          <span style={{ fontSize: '3rem', display: 'block', marginBottom: '12px' }}></span>
          <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#f8fafc', marginBottom: '6px' }}>
            No Committees Found
          </h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', maxWidth: '420px', margin: '0 auto 16px' }}>
            {searchQuery
              ? `No official committees match "${searchQuery}". Try clearing search filters.`
              : 'No committees configured in this category.'}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <button className="btn btn-secondary" onClick={() => onOpenCreateCommittee('delegation')}>
              Add Delegation Team
            </button>
            <button className="btn btn-primary" onClick={() => onOpenCreateCommittee('standing')}>
              + Add Committee
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '22px' }}>
          {filteredCommittees.map((comm) => (
            <div
              key={comm.id}
              className="glass-card"
              style={{
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                borderRadius: '16px',
                borderTop: `4px solid ${comm.color || '#3b82f6'}`,
                border: '1px solid var(--border)',
                backgroundColor: 'var(--bg-card)',
                position: 'relative',
              }}
            >
              <div>
                {/* Header Row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '14px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{
                      background: comm.color || '#3b82f6',
                      color: '#ffffff',
                      fontWeight: 800,
                      fontSize: '0.825rem',
                      padding: '3px 10px',
                      borderRadius: '6px',
                    }}>
                      {comm.code}
                    </span>
                    <span style={{
                      background: 'var(--bg-inset)',
                      color: 'var(--text-secondary)',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      padding: '3px 10px',
                      borderRadius: '6px',
                      border: '1px solid var(--border)',
                    }}>
                      {(comm.category || 'standing').toUpperCase()}
                    </span>
                    {isUserInCommittee(comm) && (
                      <span style={{
                        background: 'rgba(16, 185, 129, 0.14)',
                        color: '#10b981',
                        fontSize: '0.75rem',
                        fontWeight: 800,
                        padding: '3px 10px',
                        borderRadius: '999px',
                        border: '1px solid rgba(16, 185, 129, 0.35)',
                      }}>
                        ✓ {comm.category === 'delegation' ? 'In Delegation' : 'Your Committee'}
                      </span>
                    )}
                  </div>

                  {/* Self-Declare Membership + Dean Edit/Delete */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {currentUser && onSelfJoinCommittee && onSelfLeaveCommittee && (
                      (comm.members || []).some(m => m.user_id === currentUser.id) ? (
                        <button
                          type="button"
                          onClick={() => onSelfLeaveCommittee(comm)}
                          className="btn btn-sm btn-secondary"
                          style={{ fontSize: '0.74rem', padding: '4px 10px', fontWeight: 700, color: 'var(--text-secondary)' }}
                          title="Remove yourself from this group"
                        >
                          Leave
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelfJoinCommittee(comm)}
                          className="btn btn-sm btn-primary"
                          style={{ fontSize: '0.74rem', padding: '4px 10px', fontWeight: 800 }}
                          title={comm.category === 'delegation' ? 'Declare that you are part of the Presidential Delegation' : 'Declare that you are a member of this committee'}
                        >
                          {comm.category === 'delegation' ? "I'm in this Delegation" : "I'm in this Committee"}
                        </button>
                      )
                    )}
                    {(isDeanOrAdmin || isUserInCommittee(comm)) && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <button
                        type="button"
                        onClick={() => onOpenEditCommittee(comm)}
                        title="Edit Committee (Decree, Chair, Rapporteur & Mandates)"
                        style={{
                          background: 'var(--bg-inset)',
                          border: '1px solid var(--border)',
                          color: 'var(--text-secondary)',
                          cursor: 'pointer',
                          padding: '6px',
                          borderRadius: '6px',
                        }}
                      >
                        <Edit2 size={14} />
                      </button>
                      {isDeanOrAdmin && (
                      <button
                        type="button"
                        onClick={() => setCommitteeToDelete({ id: comm.id, name: comm.name })}
                        title="Delete Committee"
                        style={{
                          background: 'var(--status-overdue-bg)',
                          border: '1px solid var(--status-overdue-border)',
                          color: 'var(--status-overdue)',
                          cursor: 'pointer',
                          padding: '6px',
                          borderRadius: '6px',
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                      )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Title & Arabic Title */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '12px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(21, 71, 52, 0.1)', color: '#154734', flexShrink: 0 }}>
                    <Building2 size={18} />
                  </span>
                  <div>
                    <h4 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.3 }}>
                      {comm.name}
                    </h4>
                    {comm.name_ar && (
                      <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600, marginTop: '3px', direction: 'rtl', textAlign: 'left' }}>
                        {comm.name_ar}
                      </div>
                    )}
                  </div>
                </div>

                {/* Topic / Description (especially helpful for Presidential Delegation teams) */}
                {comm.description && (
                  <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 14px 0' }}>
                    {comm.description}
                  </p>
                )}

                {/* Collapsible Details & Deliverables Toggle */}
                {(() => {
                  const commTasks = (tasks || []).filter(t => t.committee_id === comm.id);
                  const pendingTasks = commTasks.filter(t => t.status !== 'done');
                  const hasDetails = Boolean(
                    comm.decree_ref ||
                    (comm.category !== 'delegation' && (comm.chair_name || comm.rapporteur_name)) ||
                    (comm.mandates && comm.mandates.length > 0) ||
                    commTasks.length > 0
                  );
                  const isExpanded = Boolean(expandedCommitteeIds[comm.id]);
                  if (!hasDetails) return null;
                  return (
                    <div style={{ marginBottom: '14px' }}>
                      <button
                        type="button"
                        onClick={() => setExpandedCommitteeIds(prev => ({ ...prev, [comm.id]: !prev[comm.id] }))}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          background: 'var(--bg-inset)',
                          border: '1px solid var(--border)',
                          color: 'var(--text-secondary)',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          cursor: 'pointer',
                        }}
                      >
                        <span>{isExpanded ? '▾ Hide Details & Deliverables' : `▸ Details & Deliverables (${commTasks.length})`}</span>
                        {pendingTasks.length > 0 && (
                          <span style={{ fontSize: '0.7rem', background: 'var(--status-pending-bg)', color: 'var(--status-pending)', padding: '1px 7px', borderRadius: '999px' }}>
                            {pendingTasks.length} Pending
                          </span>
                        )}
                      </button>

                      {isExpanded && (
                        <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          {comm.decree_ref && (
                            <div style={{
                              padding: '8px 12px',
                              background: 'var(--bg-inset)',
                              borderRadius: '8px',
                              border: '1px solid var(--border)',
                              borderLeftWidth: '4px',
                              borderLeftColor: comm.color || '#3b82f6',
                              fontSize: '0.82rem',
                              color: 'var(--text-secondary)',
                            }}>
                              <strong style={{ color: 'var(--text-main)' }}>Decree: </strong>{comm.decree_ref}
                            </div>
                          )}

                          {comm.category !== 'delegation' && (comm.chair_name || comm.rapporteur_name) && (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '10px' }}>
                              <div style={{ padding: '10px 12px', background: 'var(--status-progress-bg)', borderRadius: '8px', border: '1px solid var(--status-progress-border)' }}>
                                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--status-progress)', fontWeight: 800 }}>Committee Chair</div>
                                <div style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '2px' }}>{comm.chair_name}</div>
                                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{comm.chair_title}</div>
                              </div>
                              <div style={{ padding: '10px 12px', background: 'var(--status-revision-bg)', borderRadius: '8px', border: '1px solid var(--status-revision-border)' }}>
                                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--status-revision)', fontWeight: 800 }}>Rapporteur</div>
                                <div style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '2px' }}>{comm.rapporteur_name}</div>
                                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{comm.rapporteur_title}</div>
                              </div>
                            </div>
                          )}

                          {comm.mandates && comm.mandates.length > 0 && (
                            <div>
                              <div style={{ fontSize: '0.76rem', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 800, marginBottom: '6px' }}>
                                Mandates
                              </div>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                {comm.mandates.slice(0, 3).map((mandate, idx) => (
                                  <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                                    <Check size={14} color={comm.color || '#3b82f6'} style={{ marginTop: '2px', flexShrink: 0 }} />
                                    <span>{mandate}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {commTasks.length > 0 && (
                            <div style={{ padding: '10px 12px', background: 'var(--bg-inset)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                              <div style={{ fontSize: '0.76rem', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 800, marginBottom: '6px' }}>
                                Deliverables ({commTasks.length})
                              </div>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                {commTasks.slice(0, 3).map(task => (
                                  <div key={task.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.78rem', gap: '8px' }}>
                                    <span style={{ color: 'var(--text-main)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '220px' }}>
                                      • {task.title}
                                    </span>
                                    <span style={{ color: task.status === 'done' ? 'var(--status-done)' : 'var(--text-secondary)', fontSize: '0.72rem', flexShrink: 0 }}>
                                      {task.status === 'done' ? '✓ Done' : new Date(task.deadline).toLocaleDateString()}
                                    </span>
                                  </div>
                                ))}
                                {commTasks.length > 3 && onViewCommitteeTasks && (
                                  <button
                                    type="button"
                                    onClick={() => onViewCommitteeTasks(comm.id)}
                                    style={{ background: 'none', border: 'none', color: 'var(--accent-blue)', cursor: 'pointer', fontSize: '0.74rem', textAlign: 'left', padding: '2px 0', fontWeight: 700 }}
                                  >
                                    + View all {commTasks.length} deliverables →
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Members */}
                <div style={{ marginBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 800 }}>
                      Members ({comm.members?.length || 0})
                    </span>

                    {isDeanOrAdmin && (
                      <button
                        type="button"
                        onClick={() => onOpenAddMember(comm)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--accent-blue)',
                          cursor: 'pointer',
                          fontSize: '0.8rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontWeight: 800,
                        }}
                      >
                        <UserPlus size={14} />
                        <span>Appoint Member</span>
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {(comm.members || []).map((m) => (
                      <span
                        key={m.user_id}
                        style={{
                          fontSize: '0.825rem',
                          fontWeight: 600,
                          padding: '4px 10px',
                          borderRadius: '6px',
                          background: 'var(--bg-inset)',
                          color: 'var(--text-main)',
                          border: '1px solid var(--border)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                        title={`${m.title} ${m.name} (${m.role})`}
                      >
                        <span>{m.name.split(' ').slice(0, 3).join(' ')}</span>
                        {isDeanOrAdmin && (
                          <button
                            type="button"
                            onClick={() => onRemoveMember(comm.id, m.user_id, m.name, comm.name)}
                            title="Remove Member"
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--status-overdue)',
                              cursor: 'pointer',
                              padding: '0',
                              lineHeight: 1,
                              fontWeight: 800,
                              fontSize: '0.9rem',
                            }}
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Actions Footer */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingTop: '16px', borderTop: '1px solid var(--border)', flexWrap: 'wrap' }}>
                {onOpenCreateCommitteeTask && isDeanOrAdmin && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => onOpenCreateCommitteeTask(comm)}
                    style={{ fontSize: '0.875rem', padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}
                    title="Dispatch statutory task to this committee"
                  >
                    <Plus size={15} />
                    <span>Assign Task</span>
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setCommitteeMeetingsTab('records');
                    setSelectedCommitteeForRecords(comm);
                  }}
                  style={{ flex: 1, fontSize: '0.875rem', padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontWeight: 700 }}
                >
                  <FileText size={16} />
                  <span>View Meetings &amp; Records</span>
                </button>

                {(isDeanOrAdmin || isUserInCommittee(comm)) && (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => onRecordCommitteeMoM ? onRecordCommitteeMoM(comm) : onScheduleCommitteeMeeting(comm)}
                      style={{ fontSize: '0.875rem', padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, backgroundColor: 'rgba(37, 99, 235, 0.1)', borderColor: 'rgba(37, 99, 235, 0.3)', color: 'var(--accent-blue)' }}
                      title="Record & publish official Minutes of Meeting (MoM) for this committee"
                    >
                      <FileText size={15} />
                      <span>Record MoM</span>
                    </button>

                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => onScheduleMeetingWithDean ? onScheduleMeetingWithDean(comm) : onScheduleCommitteeMeeting(comm)}
                      style={{
                        fontSize: '0.825rem',
                        padding: '8px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontWeight: 700,
                        color: 'var(--accent-blue)',
                        borderColor: 'rgba(59, 130, 246, 0.35)',
                        backgroundColor: 'rgba(59, 130, 246, 0.08)'
                      }}
                      title="Schedule / Request executive meeting with Dean Prof. Dr. Gehan Safwat"
                    >
                      <Calendar size={15} />
                      <span>{isDeanOrAdmin ? "Meet Committee" : "Meet Dean"}</span>
                    </button>

                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => onScheduleInformationSession ? onScheduleInformationSession(comm) : onScheduleCommitteeMeeting(comm)}
                      style={{
                        fontSize: '0.825rem',
                        padding: '8px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontWeight: 700,
                        background: 'linear-gradient(135deg, #10b981, #059669)',
                        borderColor: '#059669',
                        boxShadow: '0 2px 8px rgba(16, 185, 129, 0.25)'
                      }}
                      title="Schedule an information session to give guidelines or announcements to faculty staff & students"
                    >
                      <span>Info Session</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── CENTERED CONFIRMATION MODAL: ABOLISH COMMITTEE ── */}
      {committeeToDelete && (
        <div
          className="modal-overlay"
          onClick={() => setCommitteeToDelete(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(5, 9, 20, 0.88)',
            backdropFilter: 'blur(10px)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
        >
          <div
            className="modal-content"
            onClick={e => e.stopPropagation()}
            style={{
              width: '94%',
              maxWidth: '460px',
              padding: '26px',
              borderRadius: '16px',
              backgroundColor: 'var(--bg-secondary, #ffffff)',
              border: '1.5px solid var(--border)',
              boxShadow: '0 25px 60px rgba(0,0,0,0.5)',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              color: 'var(--text-main)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(239, 68, 68, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444' }}>
                <Trash2 size={22} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)' }}>
                  Abolish Official Committee?
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  This action removes the committee and archives its mandates.
                </p>
              </div>
            </div>

            <div style={{ fontSize: '0.88rem', color: 'var(--text-main)', lineHeight: 1.5, background: 'var(--bg-inset)', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--border)' }}>
              Are you sure you want to abolish / remove the official standing committee:
              <div style={{ fontWeight: 800, marginTop: '4px', color: '#ef4444' }}>
                &ldquo;{committeeToDelete.name}&rdquo;
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setCommitteeToDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  onDeleteCommittee(committeeToDelete.id, committeeToDelete.name);
                  setCommitteeToDelete(null);
                }}
                style={{
                  background: '#ef4444',
                  borderColor: '#dc2626',
                  color: '#ffffff',
                  fontWeight: 800,
                  padding: '9px 18px'
                }}
              >
                Yes, Abolish Committee
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ── INLINE MODAL: COMMITTEE MEETINGS & RECORDS (UPCOMING, PAST & MoM) ── */}
      {selectedCommitteeForRecords && (() => {
        const comm = selectedCommitteeForRecords;
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        const commMeetings = meetings.filter((m) => {
          if ((m as any).committee_id === comm.id) return true;
          const title = (m.title || '').toLowerCase();
          return title.includes(comm.name.toLowerCase()) || title.includes(`[${comm.code.toLowerCase()}]`);
        });

        const isDocRecord = (m: Meeting) =>
          m.status !== 'pending_dean_approval' &&
          m.status !== 'rejected' &&
          (m.status === 'completed' ||
            m.status === 'action_items_pending' ||
            m.status === 'approved' ||
            Boolean(m.minutes_body && m.minutes_body.trim().length > 0) ||
            Boolean(m.decisions && m.decisions.length > 0));

        const upcomingList = commMeetings.filter(
          (m) => m.status === 'pending_dean_approval' || m.status === 'scheduled' || (m.date && new Date(m.date) >= todayStart)
        );
        const pastList = commMeetings.filter((m) => m.date && new Date(m.date) < todayStart);
        const recordsList = commMeetings.filter(isDocRecord);

        const displayed =
          committeeMeetingsTab === 'upcoming'
            ? upcomingList
            : committeeMeetingsTab === 'past'
            ? pastList
            : recordsList;

        return (
          <div
            className="modal-overlay"
            onClick={() => setSelectedCommitteeForRecords(null)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(5, 9, 20, 0.88)',
              backdropFilter: 'blur(10px)',
              zIndex: 10000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
          >
            <div
              className="modal-content"
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '96%',
                maxWidth: '760px',
                maxHeight: '88vh',
                overflowY: 'auto',
                padding: '24px',
                borderRadius: '18px',
                backgroundColor: 'var(--bg-secondary, #ffffff)',
                border: '1.5px solid var(--border)',
                boxShadow: '0 25px 60px rgba(0,0,0,0.5)',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                color: 'var(--text-main)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <Building2 size={18} color="#154734" />
                    <h3 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800 }}>
                      {comm.name} — Meetings &amp; Records
                    </h3>
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    View upcoming/new meetings, past sessions, and official Minutes of Meeting (MoM) for this group.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCommitteeForRecords(null)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
                >
                  <X size={20} />
                </button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingBottom: '12px', borderBottom: '1px solid var(--border)' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${committeeMeetingsTab === 'upcoming' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setCommitteeMeetingsTab('upcoming')}
                  style={{ fontWeight: 800 }}
                >
                  Upcoming &amp; New ({upcomingList.length})
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${committeeMeetingsTab === 'past' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setCommitteeMeetingsTab('past')}
                  style={{ fontWeight: 800 }}
                >
                  Past Meetings ({pastList.length})
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${committeeMeetingsTab === 'records' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setCommitteeMeetingsTab('records')}
                  style={{ fontWeight: 800 }}
                >
                  Record of Meetings ({recordsList.length})
                </button>
              </div>

              {displayed.length === 0 ? (
                <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.88rem', background: 'var(--bg-inset)', borderRadius: '12px', border: '1px dashed var(--border)' }}>
                  No {committeeMeetingsTab === 'upcoming' ? 'upcoming/new' : committeeMeetingsTab === 'past' ? 'past' : 'recorded MoM'} meetings found for {comm.name}.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {displayed.map((m) => (
                    <div
                      key={m.id}
                      style={{
                        padding: '14px 16px',
                        borderRadius: '12px',
                        background: 'var(--bg-inset)',
                        border: '1px solid var(--border)',
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                      }}
                    >
                      <div style={{ minWidth: '220px', flex: 1 }}>
                        <div style={{ fontWeight: 800, fontSize: '0.96rem', color: 'var(--text-main)' }}>
                          {m.title}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '4px', display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                          <span>{m.date ? new Date(m.date).toLocaleDateString() : 'TBD'}</span>
                          <span>{m.location}</span>
                          {m.chair && <span>{m.chair}</span>}
                          <span style={{ fontWeight: 700, textTransform: 'uppercase' }}>• {m.status}</span>
                        </div>
                      </div>
                      {onOpenInspectMoM && (
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          onClick={() => {
                            setSelectedCommitteeForRecords(null);
                            onOpenInspectMoM(m);
                          }}
                          style={{ fontWeight: 700 }}
                        >
                          View Details / MoM
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Modal to Import Committees & Appointed Members */}
      <CommitteeImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportSuccess={async () => {
          window.location.reload();
        }}
      />
    </div>
  );
};
