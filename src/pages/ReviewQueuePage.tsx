import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, X, Filter } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { Tag } from '../components/feedback/Tag';
import { Dialog } from '../components/feedback/Dialog';
import { SearchableSelect, SearchableOption } from '../components/feedback/SearchableSelect';
import { Finding, FindingStatus, getDisciplineFilterOptions } from '../domain/models/types';
import { ReviewAction } from '../features/review/reviewEngine';
import { labCases } from '../features/labCatalog/cases';

interface QueueItem {
  runId: string;
  runTitle: string;
  discipline: string;
  templateId?: string;
  type: 'finding' | 'check';
  finding?: Finding;
  checkId?: string;
  step: string;
  title: string;
  detail: string;
  source: string;
  status: FindingStatus | 'Pending verification';
  severity: 'error' | 'warn' | 'info';
  reviewNote?: string;
}

export const ReviewQueuePage: React.FC = () => {
  const { state, applyReviewAction, loadMultidisciplinaryDemoRuns, showToast } = useWorkspace();

  const [search, setSearch] = useState('');
  const [selectedDiscipline, setSelectedDiscipline] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedRunId, setSelectedRunId] = useState('');

  // Dialog state for review action
  const [activeItem, setActiveItem] = useState<QueueItem | null>(null);
  const [reviewAction, setReviewAction] = useState<ReviewAction>('confirm');
  const [rationale, setRationale] = useState('');
  const [correctionRevisionId, setCorrectionRevisionId] = useState('');

  // Aggregate all findings and unresolved checks across runs
  const queueItems = useMemo<QueueItem[]>(() => {
    const items: QueueItem[] = [];

    for (const r of state.runs) {
      const proto = r.protocolSnapshot || state.protocols.find((p) => p.id === r.protocolId);
      const discipline = r.discipline || proto?.discipline || 'Physics';

      // 1. Findings (rule-based or AI semantic checks)
      if (Array.isArray(r.findings)) {
        for (const f of r.findings) {
          items.push({
            runId: r.id,
            runTitle: r.title,
            discipline,
            templateId: r.templateId,
            type: 'finding',
            finding: f,
            step: f.step,
            title: f.title,
            detail: f.detail,
            source: f.source || 'Rule-based check',
            status: f.status,
            severity: f.severity || (f.id === 'resistor' ? 'error' : 'warn'),
            reviewNote: f.reviewNote,
          });
        }
      }

      // 2. Unresolved protocol checks that are not already captured in findings
      if (Array.isArray(r.checks)) {
        for (const c of r.checks.filter((chk) => !chk.ok)) {
          const alreadyInFindings = (r.findings || []).some((f) => f.id === c.id || f.step === c.step);
          if (!alreadyInFindings) {
            items.push({
              runId: r.id,
              runTitle: r.title,
              discipline,
              templateId: r.templateId,
              type: 'check',
              checkId: c.id,
              step: c.step,
              title: c.title,
              detail: c.detail,
              source: 'Deterministic protocol check',
              status: 'Pending verification',
              severity: 'warn',
            });
          }
        }
      }
    }

    return items;
  }, [state.runs, state.protocols]);

  const uniqueDisciplines = useMemo(
    () => getDisciplineFilterOptions(queueItems.map((q) => q.discipline)),
    [queueItems]
  );

  useEffect(() => {
    if (!selectedTemplateId || !selectedDiscipline) return;
    const match = labCases.find((c) => c.id === selectedTemplateId);
    if (match && match.discipline !== selectedDiscipline) {
      setSelectedTemplateId('');
    }
  }, [selectedDiscipline, selectedTemplateId]);

  const templateOptions: SearchableOption[] = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of queueItems) {
      if (item.templateId) {
        counts.set(item.templateId, (counts.get(item.templateId) || 0) + 1);
      }
    }
    const matchingCases = selectedDiscipline
      ? labCases.filter((c) => c.discipline === selectedDiscipline)
      : labCases;
    return [
      {
        value: '',
        label: `All ${matchingCases.length} templates`,
        sublabel: selectedDiscipline || 'All 9 disciplines',
      },
      ...matchingCases.map((c) => ({
        value: c.id,
        label: `${c.id} · ${c.title}`,
        sublabel: `${c.discipline} · ${counts.get(c.id) || 0} findings`,
        keywords: `${c.id} ${c.title} ${c.discipline}`,
      })),
    ];
  }, [queueItems, selectedDiscipline]);

  const uniqueRuns = useMemo(() => {
    return state.runs
      .filter((r) => {
        const proto = r.protocolSnapshot || state.protocols.find((p) => p.id === r.protocolId);
        const discipline = r.discipline || proto?.discipline || 'Physics';
        if (selectedDiscipline && discipline !== selectedDiscipline) return false;
        if (selectedTemplateId && r.templateId !== selectedTemplateId) return false;
        return true;
      })
      .map((r) => ({
        id: r.id,
        title: r.title,
        templateId: r.templateId,
        findingCount: queueItems.filter((q) => q.runId === r.id).length,
      }));
  }, [state.runs, state.protocols, queueItems, selectedDiscipline, selectedTemplateId]);

  useEffect(() => {
    if (selectedRunId && !uniqueRuns.some((r) => r.id === selectedRunId)) {
      setSelectedRunId('');
    }
  }, [selectedRunId, uniqueRuns]);

  const runOptions: SearchableOption[] = useMemo(() => {
    return [
      {
        value: '',
        label: `All Runs (${uniqueRuns.length})`,
        sublabel: 'Filter by specific saved run',
      },
      ...uniqueRuns.map((r) => ({
        value: r.id,
        label: `${r.id}: ${r.title}`,
        sublabel: `${r.templateId ? `${r.templateId} · ` : ''}${r.findingCount} findings`,
        keywords: `${r.id} ${r.title} ${r.templateId || ''}`,
      })),
    ];
  }, [uniqueRuns]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return queueItems.filter((item) => {
      if (selectedDiscipline && item.discipline !== selectedDiscipline) return false;
      if (selectedTemplateId && item.templateId !== selectedTemplateId) return false;
      if (selectedRunId && item.runId !== selectedRunId) return false;
      if (selectedStatus !== 'all' && item.status !== selectedStatus) return false;

      if (!q) return true;
      return (
        item.runId.toLowerCase().includes(q) ||
        item.runTitle.toLowerCase().includes(q) ||
        (item.templateId && item.templateId.toLowerCase().includes(q)) ||
        item.title.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.step.toLowerCase().includes(q) ||
        item.discipline.toLowerCase().includes(q)
      );
    });
  }, [queueItems, search, selectedDiscipline, selectedTemplateId, selectedRunId, selectedStatus]);

  const handleLoadDemoWorkspace = () => {
    const created = loadMultidisciplinaryDemoRuns();
    showToast(
      created.length > 0
        ? `Loaded ${created.length} multidisciplinary synthetic runs across all 9 disciplines.`
        : 'All 9 discipline synthetic demo runs are already loaded.'
    );
  };

  // Counts
  const openCount = queueItems.filter((q) => q.status === 'Open' || q.status === 'Pending verification').length;
  const confirmedCount = queueItems.filter((q) => q.status === 'Confirmed').length;
  const correctedCount = queueItems.filter((q) => q.status === 'Corrected').length;
  const dismissedCount = queueItems.filter((q) => q.status === 'Dismissed').length;

  const handleOpenReviewDialog = (item: QueueItem) => {
    setActiveItem(item);
    setReviewAction(item.status === 'Open' ? 'confirm' : 'reopen');
    setRationale(item.reviewNote || '');
    setCorrectionRevisionId('');
  };

  const handleSubmitReview = () => {
    if (!activeItem || !activeItem.finding) return;
    if (!rationale.trim()) {
      showToast('Please provide a review rationale.');
      return;
    }

    applyReviewAction(
      activeItem.runId,
      activeItem.finding.id,
      reviewAction,
      rationale.trim(),
      correctionRevisionId.trim() || undefined
    );

    setActiveItem(null);
    setRationale('');
  };

  return (
    <div>
      <div className="page-head">
        <div className="page-head-titles">
          <div className="eyebrow">QUALITY ASSURANCE & AUDITING</div>
          <h1>Review Queue</h1>
          <p>
            Audit, confirm, correct, and resolve discrepancies and documentation gaps across all experimental runs.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn" onClick={handleLoadDemoWorkspace}>
            Load Synthetic Demo Workspace
          </button>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div className="statcard">
          <div className="label">Total Items</div>
          <div className="num">{queueItems.length}</div>
        </div>
        <div className="statcard">
          <div className="label">Open / Pending</div>
          <div className="num" style={{ color: 'var(--warn)' }}>{openCount}</div>
        </div>
        <div className="statcard">
          <div className="label">Confirmed</div>
          <div className="num" style={{ color: 'var(--green-dark)' }}>{confirmedCount}</div>
        </div>
        <div className="statcard">
          <div className="label">Corrected</div>
          <div className="num" style={{ color: 'var(--cloud-blue)' }}>{correctedCount}</div>
        </div>
        <div className="statcard">
          <div className="label">Dismissed</div>
          <div className="num" style={{ color: 'var(--muted)' }}>{dismissedCount}</div>
        </div>
      </div>

      {/* Filters Bar */}
      <div
        className="section"
        style={{
          padding: '16px',
          marginBottom: '20px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1', minWidth: '240px' }}>
          <Search size={15} style={{ color: 'var(--muted)' }} />
          <input
            type="text"
            placeholder="Search queue by run ID, title, or requirement..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', fontSize: '13px' }}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <Filter size={14} style={{ color: 'var(--muted)' }} />

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            style={{ fontSize: '13px', padding: '6px 10px', borderRadius: 'var(--radius)' }}
          >
            <option value="all">All Statuses ({queueItems.length})</option>
            <option value="Open">Open</option>
            <option value="Pending verification">Pending verification</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Corrected">Corrected</option>
            <option value="Dismissed">Dismissed</option>
            <option value="Reopened">Reopened</option>
          </select>

          {/* Discipline Filter */}
          <select
            aria-label="Filter review queue by discipline"
            value={selectedDiscipline}
            onChange={(e) => setSelectedDiscipline(e.target.value)}
            style={{ fontSize: '13px', padding: '6px 10px', borderRadius: 'var(--radius)' }}
          >
            <option value="">All Disciplines</option>
            {uniqueDisciplines.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          {/* Template Filter (all 100 templates) */}
          <SearchableSelect
            ariaLabel="Filter review queue by experiment template"
            options={templateOptions}
            value={selectedTemplateId}
            onChange={setSelectedTemplateId}
            placeholder="All 100 templates"
            searchPlaceholder="Search LAB-001..LAB-100..."
            minWidth="230px"
          />

          {/* Run Filter */}
          <SearchableSelect
            ariaLabel="Filter review queue by saved run"
            options={runOptions}
            value={selectedRunId}
            onChange={setSelectedRunId}
            placeholder={`All Runs (${uniqueRuns.length})`}
            searchPlaceholder="Search run ID or title..."
            emptyText="No runs match the active discipline/template filter"
            minWidth="220px"
          />
        </div>
      </div>

      {/* Queue Table */}
      <div className="section">
        {filteredItems.length === 0 ? (
          <div className="callout" style={{ background: 'var(--selected)', borderColor: 'var(--green)' }}>
            <p style={{ color: 'var(--green-dark)', fontWeight: 500, margin: '0 0 12px' }}>
              {queueItems.length === 0
                ? 'Review queue is clear. All experimental runs meet their protocol requirements.'
                : selectedTemplateId
                  ? `No review queue items for ${selectedTemplateId} under the current filters.`
                  : 'No review queue items match the current search or status filters.'}
            </p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <Link
                to={selectedTemplateId ? `/experiments/${selectedTemplateId}` : '/experiments'}
                className="btn primary"
              >
                {selectedTemplateId ? `Open ${selectedTemplateId} Experiment` : 'Browse All 100 Experiments'}
              </Link>
              {(selectedDiscipline || selectedTemplateId || selectedRunId || selectedStatus !== 'all' || search) && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setSearch('');
                    setSelectedDiscipline('');
                    setSelectedTemplateId('');
                    setSelectedRunId('');
                    setSelectedStatus('all');
                  }}
                >
                  Reset Filters
                </button>
              )}
              <button type="button" className="btn" onClick={handleLoadDemoWorkspace}>
                Load Synthetic Demo Workspace
              </button>
            </div>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: '90px' }}>Run</th>
                  <th style={{ width: '80px' }}>Step</th>
                  <th>Finding / Requirement</th>
                  <th style={{ width: '130px' }}>Discipline</th>
                  <th style={{ width: '130px' }}>Source</th>
                  <th style={{ width: '120px' }}>Status</th>
                  <th style={{ width: '130px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item, idx) => (
                  <tr key={`${item.runId}_${item.step}_${idx}`}>
                    <td>
                      <Link
                        to={item.templateId ? `/experiments/${item.templateId}` : `/runs/${item.runId}`}
                        className="mono"
                        style={{ fontWeight: 600, color: 'var(--green-dark)' }}
                      >
                        {item.runId}
                      </Link>
                    </td>
                    <td>
                      <Tag variant={item.severity === 'error' ? 'error' : 'warn'}>{item.step}</Tag>
                    </td>
                    <td>
                      <div className="table-name" style={{ fontWeight: 600 }}>{item.title}</div>
                      <div className="small muted">{item.detail}</div>
                      {item.reviewNote && (
                        <div className="small" style={{ marginTop: '4px', fontStyle: 'italic', color: 'var(--ink)' }}>
                          Reviewer note: {item.reviewNote}
                        </div>
                      )}
                    </td>
                    <td>
                      <Tag variant="default">{item.discipline}</Tag>
                    </td>
                    <td>
                      <span className="small muted">{item.source}</span>
                    </td>
                    <td>
                      <Tag
                        variant={
                          item.status === 'Confirmed'
                            ? 'ok'
                            : item.status === 'Corrected'
                            ? 'blue'
                            : item.status === 'Dismissed'
                            ? 'default'
                            : 'warn'
                        }
                      >
                        {item.status}
                      </Tag>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        {item.type === 'finding' && item.finding ? (
                          <button
                            className="btn primary"
                            style={{ fontSize: '11px', padding: '3px 8px' }}
                            onClick={() => handleOpenReviewDialog(item)}
                          >
                            Review
                          </button>
                        ) : null}
                        <Link
                          to={item.templateId ? `/experiments/${item.templateId}` : `/runs/${item.runId}`}
                          className="btn ghost"
                          style={{ fontSize: '11px', padding: '3px 8px' }}
                        >
                          Open
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Interactive Review Action Dialog */}
      <Dialog
        isOpen={Boolean(activeItem)}
        title="Review experimental finding"
        onClose={() => setActiveItem(null)}
        footer={
          <>
            <button className="btn ghost" onClick={() => setActiveItem(null)}>
              Cancel
            </button>
            <button className="btn primary" onClick={handleSubmitReview}>
              Apply review transition
            </button>
          </>
        }
      >
        {activeItem && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <span className="small muted">Run: {activeItem.runId} · Step {activeItem.step}</span>
              <h3 style={{ margin: '4px 0 2px', fontSize: '15px' }}>{activeItem.title}</h3>
              <p className="small" style={{ lineHeight: 1.5, color: 'var(--muted)' }}>
                {activeItem.detail}
              </p>
            </div>

            <div className="field">
              <label htmlFor="review-action-select">Review Transition Action</label>
              <select
                id="review-action-select"
                value={reviewAction}
                onChange={(e) => setReviewAction(e.target.value as ReviewAction)}
                style={{ width: '100%', fontSize: '13px' }}
              >
                <option value="confirm">Confirm finding (Accepted discrepancy)</option>
                <option value="correct">Correct finding (Remediated observation)</option>
                <option value="dismiss">Dismiss finding (False positive or acceptable deviation)</option>
                <option value="reopen">Reopen finding (Requires further investigation)</option>
              </select>
            </div>

            {reviewAction === 'correct' && (
              <div className="field">
                <label htmlFor="corr-rev-id">Correction Revision ID (Optional)</label>
                <input
                  id="corr-rev-id"
                  type="text"
                  placeholder="e.g. REV-LT-001-2"
                  value={correctionRevisionId}
                  onChange={(e) => setCorrectionRevisionId(e.target.value)}
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="review-rationale">Review Rationale & Grounding (Required)</label>
              <textarea
                id="review-rationale"
                rows={3}
                placeholder="Explain the scientific basis, equipment check, or rationale for this review decision..."
                value={rationale}
                onChange={(e) => setRationale(e.target.value)}
                style={{ width: '100%', fontSize: '13px', lineHeight: 1.5 }}
              />
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
};
