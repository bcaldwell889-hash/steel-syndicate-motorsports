
import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import './ComplianceDashboard.css';
import ComplianceEvidence from './ComplianceEvidence';

const categories = [
  'Roll cage and chassis',
  'Seats and occupant restraints',
  'Fire protection and emergency equipment',
  'Electrical and battery',
  'Fuel, cooling, and exhaust',
  'Suspension, wheels, and brakes',
  'Body, interior, and exterior',
  'Vehicle documentation and identification',
];

const statusLabels = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  ready_for_review: 'Ready for Review',
  accepted: 'Accepted',
  not_applicable: 'Not Applicable',
};

export default function ComplianceDashboard() {
  const [items, setItems] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('all');
  const [filter, setFilter] = useState('all');
  const [savingId, setSavingId] = useState(null);
  const [expandedIds, setExpandedIds] = useState([]);
  const [noteDrafts, setNoteDrafts] = useState({});

  async function loadItems() {
    setLoading(true);

    const { data, error: loadError } = await supabase
      .from('compliance_items')
      .select('*')
      .order('sort_order', { ascending: true });

    if (loadError) {
      setError(loadError.message);
    } else {
      setItems(data || []);
      setError('');
    }

    setLoading(false);
  }

async function loadTasks() {
  const { data, error: taskError } = await supabase
    .from('build_tasks')
    .select('id, title, status, priority')
    .order('title');

  if (taskError) {
    setError(taskError.message);
  } else {
    setTasks(data || []);
  }
}


useEffect(() => {
  loadItems();
  loadTasks();
}, []);

  async function updateStatus(id, inspection_status) {
    setSavingId(id);
    setError('');

    const { error: updateError } = await supabase
      .from('compliance_items')
      .update({
        inspection_status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (updateError) {
      setError(updateError.message);
    } else {
      await loadItems();
    }

    setSavingId(null);
  }

async function updateLinkedTask(id, linkedTaskId) {
  setSavingId(id);
  setError('');

  const { error: updateError } = await supabase
    .from('compliance_items')
    .update({
      linked_task_id: linkedTaskId || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('id');

  if (updateError) {
    setError(updateError.message);
  } else {
    await loadItems();
  }

  setSavingId(null);
}

function toggleExpanded(item) {
  setExpandedIds(previous =>
    previous.includes(item.id)
      ? previous.filter(id => id !== item.id)
      : [...previous, item.id]
  );

  setNoteDrafts(previous => ({
    ...previous,
    [item.id]:
      previous[item.id] ?? item.evidence_notes ?? '',
  }));
}

async function saveNotes(itemId) {
  setSavingId(itemId);
  setError('');

  const notes = noteDrafts[itemId] ?? '';

  const { data, error: updateError } = await supabase
    .from('compliance_items')
    .update({
      evidence_notes: notes,
      updated_at: new Date().toISOString(),
    })
    .eq('id', itemId)
    .select('id');

  if (updateError) {
    setError(updateError.message);
  } else if (!data?.length) {
    setError('Notes were not saved. Check your permissions.');
  } else {
    await loadItems();
  }

  setSavingId(null);
}


  const filteredItems = items.filter(item => {
    if (category !== 'all' && item.category !== category) {
      return false;
    }

    if (filter === 'required') {
      return item.requirement_type === 'required';
    }

    if (filter === 'incomplete') {
      return !['accepted', 'not_applicable'].includes(
        item.inspection_status
      );
    }

    if (filter === 'review') {
      return item.verification_status !== 'verified';
    }

    return true;
  });

  const accepted = items.filter(
    item => item.inspection_status === 'accepted'
  ).length;

  const required = items.filter(
    item => item.requirement_type === 'required'
  ).length;

  const pendingVerification = items.filter(
    item => item.verification_status !== 'verified'
  ).length;

  return (
    <section className="compliance-dashboard">
      <div className="compliance-heading">
        <div>
          <h2>ARA COMPLIANCE MANAGER</h2>
          <p>
            Fiesta ST #52 — Limited 2WD
          </p>
        </div>
        <span className="compliance-rule-year">
          2027 RULE VERIFICATION REQUIRED
        </span>
      </div>

      {error && (
        <p className="compliance-error" role="alert">
          {error}
        </p>
      )}

      <div className="compliance-stats">
        <div>
          <strong>{items.length}</strong>
          <span>Total Items</span>
        </div>
        <div>
          <strong>{required}</strong>
          <span>Required (2026 Baseline)</span>
        </div>
        <div>
          <strong>{accepted}</strong>
          <span>Marked Accepted</span>
        </div>
        <div>
          <strong>{pendingVerification}</strong>
          <span>Rules to Verify</span>
        </div>
      </div>

      <div className="compliance-filters">
        <label>
          Category
          <select
            value={category}
            onChange={event => setCategory(event.target.value)}
          >
            <option value="all">All Categories</option>
            {categories.map(name => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Show
          <select
            value={filter}
            onChange={event => setFilter(event.target.value)}
          >
            <option value="all">All Items</option>
            <option value="required">Required</option>
            <option value="incomplete">Incomplete</option>
            <option value="review">Rules Needing Verification</option>
          </select>
        </label>
      </div>

      {loading ? (
        <p>Loading compliance records...</p>
      ) : (
        <div className="compliance-list">
          {filteredItems.length === 0 && (
            <p>
              No compliance records match this filter.
              {items.length === 0 &&
                ' The checklist has not been imported yet.'}
            </p>
          )}

          
{filteredItems.map(item => {
  const expanded = expandedIds.includes(item.id);

  const linkedTask = tasks.find(
    task => task.id === item.linked_task_id
  );

  return (
    <article
      className="compliance-item"
      key={item.id}
    >
      <button
        type="button"
        className="compliance-toggle"
        aria-expanded={expanded}
        onClick={() => toggleExpanded(item)}
      >
        <span className="compliance-toggle-text">
          <strong>{item.requirement}</strong>
          <small>
            {item.category} ·{' '}
            {statusLabels[item.inspection_status]}
          </small>
        </span>

        <span className="compliance-toggle-right">
          <span className="compliance-type">
            {item.requirement_type}
          </span>
          <span aria-hidden="true">
            {expanded ? '−' : '+'}
          </span>
        </span>
      </button>

      {expanded && (
        <div className="compliance-details">
          <p className="compliance-rule">
            Rule: {item.rule_reference || 'Not yet verified'}
          </p>

          <p className="compliance-verification">
            Verification:{' '}
            {item.verification_status.replaceAll('_', ' ')}
          </p>

          <label>
            Inspection status
            <select
              value={item.inspection_status}
              disabled={savingId === item.id}
              onChange={event =>
                updateStatus(item.id, event.target.value)
              }
            >
              {Object.entries(statusLabels).map(
                ([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                )
              )}
            </select>
          </label>

          <label>
            Linked build task
            <select
              value={item.linked_task_id || ''}
              disabled={savingId === item.id}
              onChange={event =>
                updateLinkedTask(item.id, event.target.value)
              }
            >
              <option value="">No linked task</option>

              {tasks.map(task => (
                <option key={task.id} value={task.id}>
                  {task.title}
                </option>
              ))}
            </select>
          </label>

          {linkedTask && (
            <div className="compliance-linked-task">
              <strong>{linkedTask.title}</strong>
              <span>
                Status: {linkedTask.status.replaceAll('_', ' ')}
              </span>
              <span>
                Priority: {linkedTask.priority}
              </span>
            </div>
          )}

          <label className="compliance-notes-label">
            Technical notes / evidence
            <textarea
              rows={5}
              value={
                noteDrafts[item.id] ??
                item.evidence_notes ??
                ''
              }
              onChange={event =>
                setNoteDrafts(previous => ({
                  ...previous,
                  [item.id]: event.target.value,
                }))
              }
              placeholder="Record measurements, fabrication notes, inspection findings, or supporting documentation..."
            />
          </label>

          <button
            type="button"
            className="compliance-save-notes"
            disabled={savingId === item.id}
            onClick={() => saveNotes(item.id)}
          >
            {savingId === item.id
              ? 'Saving...'
              : 'Save Technical Notes'}
          </button>

          <ComplianceEvidence complianceItemId={item.id} />
          
        </div>
      )}
    </article>
  );
})}

        </div>
      )}
    </section>
  );
}
