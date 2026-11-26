import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import './PartsBudget.css';

const STATUSES = ['planned', 'ordered', 'received', 'installed', 'cancelled'];
const CATEGORIES = ['roll_cage', 'seats_harnesses', 'fire_safety', 'electrical', 'suspension', 'brakes', 'drivetrain', 'wheels_tires', 'bodywork', 'tools', 'other'];
const blank = { name: '', category: 'other', supplier: '', quantity: '1', estimated_unit_cost: '', actual_unit_cost: '', status: 'planned', order_date: '', received_date: '', notes: '' };
const money = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value) || 0);
const pretty = value => value.replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase());

export default function PartsBudget() {
  const [parts, setParts] = useState([]);
  const [form, setForm] = useState({ ...blank });
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [budgetInput, setBudgetInput] = useState('');
  const [budget, setBudget] = useState(null);
  const [budgetSaving, setBudgetSaving] = useState(false);
  const [filter, setFilter] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    const [partResult, budgetResult] = await Promise.all([
      supabase.from('build_parts').select('*').order('created_at', { ascending: false }),
      supabase.from('build_budget').select('budget_amount').eq('id', 1).maybeSingle(),
    ]);
    if (partResult.error || budgetResult.error) {
      setError(partResult.error?.message || budgetResult.error?.message);
    } else {
      setParts(partResult.data || []);
      const amount = budgetResult.data?.budget_amount ?? null;
      setBudget(amount);
      setBudgetInput(amount === null ? '' : String(amount));
      setError('');
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const totals = useMemo(() => parts.reduce((sum, part) => {
    if (part.status === 'cancelled') return sum;
    const quantity = Number(part.quantity) || 0;
    sum.estimated += quantity * (Number(part.estimated_unit_cost) || 0);
    if (part.actual_unit_cost !== null) {
      sum.actual += quantity * Number(part.actual_unit_cost);
    }
    if (['ordered', 'received', 'installed'].includes(part.status)) sum.committed += quantity * (Number(part.actual_unit_cost ?? part.estimated_unit_cost) || 0);
    return sum;
  }, { estimated: 0, actual: 0, committed: 0 }), [parts]);

  const visible = parts.filter(part => filter === 'all' || part.status === filter);
  const setField = (field, value) => setForm(previous => ({ ...previous, [field]: value }));
  const reset = () => { setForm({ ...blank }); setEditingId(null); };

  async function savePart(event) {
    event.preventDefault();
    if (saving) return;
    setError('');
    const quantity = Number(form.quantity);
    const estimate = form.estimated_unit_cost === '' ? null : Number(form.estimated_unit_cost);
    const actual = form.actual_unit_cost === '' ? null : Number(form.actual_unit_cost);
    if (!form.name.trim() || !Number.isInteger(quantity) || quantity < 1 ||
        (estimate !== null && (!Number.isFinite(estimate) || estimate < 0)) ||
        (actual !== null && (!Number.isFinite(actual) || actual < 0))) {
      setError('Enter a part name, a positive whole-number quantity, and valid nonnegative costs.');
      return;
    }
    setSaving(true);
    const payload = {
      name: form.name.trim(), category: form.category,
      supplier: form.supplier.trim() || null, quantity,
      estimated_unit_cost: estimate, actual_unit_cost: actual,
      status: form.status, order_date: form.order_date || null,
      received_date: form.received_date || null,
      notes: form.notes.trim() || null,
      updated_at: new Date().toISOString(),
    };
    const result = editingId
      ? await supabase.from('build_parts').update(payload).eq('id', editingId).select('id')
      : await supabase.from('build_parts').insert(payload).select('id');
    if (result.error || !result.data?.length) setError(result.error?.message || 'The part was not saved. Check permissions.');
    else { reset(); await load(); }
    setSaving(false);
  }

  function editPart(part) {
    setEditingId(part.id);
    setForm({
      name: part.name, category: part.category, supplier: part.supplier || '',
      quantity: String(part.quantity),
      estimated_unit_cost: part.estimated_unit_cost === null ? '' : String(part.estimated_unit_cost),
      actual_unit_cost: part.actual_unit_cost === null ? '' : String(part.actual_unit_cost),
      status: part.status, order_date: part.order_date || '',
      received_date: part.received_date || '', notes: part.notes || '',
    });
  }

  async function removePart(part) {
    if (!window.confirm(`Delete "${part.name}"?`)) return;
    const { data, error: deleteError } = await supabase.from('build_parts').delete().eq('id', part.id).select('id');
    if (deleteError || !data?.length) setError(deleteError?.message || 'Part could not be deleted.');
    else { if (editingId === part.id) reset(); await load(); }
  }

  async function saveBudget(event) {
    event.preventDefault();
    const value = budgetInput.trim() === '' ? null : Number(budgetInput);
    if (value !== null && (!Number.isFinite(value) || value < 0)) {
      setError('Budget must be a nonnegative number.'); return;
    }
    setBudgetSaving(true);
    setError('');
    const { error: budgetError } = await supabase.from('build_budget').upsert({ id: 1, budget_amount: value, updated_at: new Date().toISOString() }, { onConflict: 'id' });
    if (budgetError) setError(budgetError.message);
    else setBudget(value);
    setBudgetSaving(false);
  }

  return (
    <section className="parts-budget">
      <header className="parts-header"><div><p className="parts-eyebrow">STEEL SYNDICATE MOTORSPORTS / BUILD HQ</p><h2>PARTS & BUDGET</h2><p>Fiesta ST #52 — equipment, purchasing, and build costs</p></div><button type="button" onClick={load} disabled={loading}>Refresh</button></header>
      {error && <p className="parts-error" role="alert">{error}</p>}
      <div className="parts-stats">
        <div><span>Estimated parts cost</span><strong>{money(totals.estimated)}</strong></div>
        <div><span>Actual costs entered</span><strong>{money(totals.actual)}</strong></div>
        <div><span>Ordered / received / installed</span><strong>{money(totals.committed)}</strong></div>
        <div><span>Budget remaining vs. committed</span><strong>{budget === null ? 'Not set' : money(budget - totals.committed)}</strong></div>
      </div>
      <p className="parts-note">Actual costs are totals for items with an actual unit cost entered; committed costs use actual cost when available, otherwise estimated cost. These are planning figures, not accounting records.</p>
      <form className="parts-budget-form" onSubmit={saveBudget}><label>Parts budget (USD)<input type="number" min="0" step="0.01" value={budgetInput} onChange={e => setBudgetInput(e.target.value)} placeholder="Set a parts budget" /></label><button type="submit" disabled={budgetSaving}>{budgetSaving ? 'Saving…' : 'Save budget'}</button></form>
      <form className="parts-form" onSubmit={savePart}>
        <h3>{editingId ? 'EDIT PART' : 'ADD PART'}</h3>
        <div className="parts-grid">
          <label>Part / item name<input required maxLength={200} value={form.name} onChange={e => setField('name', e.target.value)} /></label>
          <label>Category<select value={form.category} onChange={e => setField('category', e.target.value)}>{CATEGORIES.map(item => <option key={item} value={item}>{pretty(item)}</option>)}</select></label>
          <label>Supplier<input value={form.supplier} onChange={e => setField('supplier', e.target.value)} /></label>
          <label>Quantity<input type="number" min="1" step="1" required value={form.quantity} onChange={e => setField('quantity', e.target.value)} /></label>
          <label>Estimated unit cost ($)<input type="number" min="0" step="0.01" value={form.estimated_unit_cost} onChange={e => setField('estimated_unit_cost', e.target.value)} /></label>
          <label>Actual unit cost ($)<input type="number" min="0" step="0.01" value={form.actual_unit_cost} onChange={e => setField('actual_unit_cost', e.target.value)} /></label>
          <label>Status<select value={form.status} onChange={e => setField('status', e.target.value)}>{STATUSES.map(item => <option key={item} value={item}>{pretty(item)}</option>)}</select></label>
          <label>Order date<input type="date" value={form.order_date} onChange={e => setField('order_date', e.target.value)} /></label>
          <label>Received date<input type="date" value={form.received_date} onChange={e => setField('received_date', e.target.value)} /></label>
          <label className="parts-wide">Notes<textarea rows="3" value={form.notes} onChange={e => setField('notes', e.target.value)} /></label>
        </div>
        <div className="parts-actions"><button type="submit" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add part'}</button>{editingId && <button type="button" className="parts-secondary" onClick={reset}>Cancel</button>}</div>
      </form>
      <div className="parts-list-heading"><h3>PARTS INVENTORY ({parts.length})</h3><label>Filter <select value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All</option>{STATUSES.map(item => <option key={item} value={item}>{pretty(item)}</option>)}</select></label></div>
      {loading ? <p>Loading parts…</p> : visible.length === 0 ? <p>No parts match this filter.</p> : <div className="parts-list">{visible.map(part => <article className="parts-item" key={part.id}><div><strong>{part.name}</strong><p>{pretty(part.category)} · {pretty(part.status)} · Qty {part.quantity}{part.supplier ? ` · ${part.supplier}` : ''}</p><p>Estimated: {part.estimated_unit_cost === null ? '—' : money(part.quantity * part.estimated_unit_cost)} · Actual: {part.actual_unit_cost === null ? 'Not entered' : money(part.quantity * part.actual_unit_cost)}</p>{part.notes && <p>{part.notes}</p>}</div><div className="parts-actions"><button type="button" className="parts-secondary" onClick={() => editPart(part)}>Edit</button><button type="button" className="parts-danger" onClick={() => removePart(part)}>Delete</button></div></article>)}</div>}
    </section>
  );
}
