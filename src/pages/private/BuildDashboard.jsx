import AnalyticsDashboard from './AnalyticsDashboard';
import VideoManager from './VideoManager';
import PaddockModeration from './PaddockModeration';
import RallyOperations from './RallyOperations';

import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import BuildHQSidebar from './BuildHQSidebar';
import './BuildHQLayout.css';
import { supabase } from '../../lib/supabase';
import './BuildDashboard.css';
import BuildTimeline from './BuildTimeline';
import ComplianceDashboard from './ComplianceDashboard';
import PartsBudget from './PartsBudget';
import PhotoManager from './PhotoManager';
import BuildJournal from './BuildJournal';
import HomepageSettings from './HomepageSettings';
import CrewManager from './CrewManager';

const emptyTask = {
  title: '',
  description: '',
  category: 'general',
  status: 'not_started',
  priority: 'medium',
  start_date: '',
  due_date: '',
  is_milestone: false,
};

const categories = [
  'general',
  'interior',
  'roll_cage',
  'fabrication',
  'safety',
  'electrical',
  'suspension',
  'drivetrain',
  'bodywork',
  'testing',
  'compliance',
];

const statuses = [
  'not_started',
  'in_progress',
  'blocked',
  'completed',
];

const label = (value) =>
  value.replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase());

export default function BuildDashboard() {
  const location = useLocation();
  const navigate = useNavigate();
  const section = location.pathname.split('/')[2] || 'overview';
  const [tasks, setTasks] = useState([]);
  const [dependencies, setDependencies] = useState([]);
  const [selectedDependencies, setSelectedDependencies] = useState([]);
  const [form, setForm] = useState(emptyTask);
  const [editingId, setEditingId] = useState(null);
  const [role,setRole]=useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function loadTasks() {
    const { data, error } = await supabase
      .from('build_tasks')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setTasks(data || []);
    }
  }


async function loadDependencies() {

  const { data, error } = await supabase
    .from('task_dependencies')
    .select('id, task_id, depends_on_task_id');


  if (error) {
    setError(error.message);
  } else {
    setDependencies(data || []);
  }
}

  useEffect(() => {
    let active = true;

    async function initialize() {
      const { data, error } = await supabase.auth.getUser();

      if (!active) return;

      if (error || !data.user) {
        setError('Unable to verify your session.');
        setLoading(false);
        return;
      }

      setUser(data.user);
      const membership=await supabase.rpc('ssm_role'); setRole(membership.data);
      await loadTasks();
      await loadDependencies();
      if (active) setLoading(false);
    }

    initialize();

    return () => { active = false; };
  }, []);

  function updateForm(field, value) {
    setForm(previous => ({
      ...previous,
      [field]: value,
    }));
  }

  function resetForm() {
    setForm({ ...emptyTask });
    setEditingId(null);
  }

  async function saveTask(event) {
    event.preventDefault();
    if (!user || saving) return;

    setSaving(true);
    setError('');

const payload = {
  ...form,
  title: form.title.trim(),
  description: form.description.trim() || null,
  start_date: form.start_date || null,
  due_date: form.due_date || null,
  completed_at:
    form.status === 'completed'
      ? new Date().toISOString()
      : null,
  updated_at: new Date().toISOString(),
};

    let result;

    if (editingId) {
      result = await supabase
        .from('build_tasks')
        .update(payload)
        .eq('id', editingId)
        .select();
    } else {
      result = await supabase
        .from('build_tasks')
        .insert({
          ...payload,
          created_by: user.id,
        })
        .select();
    }

    if (result.error) {
      setError(result.error.message);
    } else if (!result.data?.length) {
      setError('No task was saved. Check your permissions.');
    } else {
      resetForm();
      await loadTasks();
    }

    setSaving(false);
  }

  function editTask(task) {
    setEditingId(task.id);
    setForm({
      title: task.title,
      description: task.description || '',
      category: task.category,
      status: task.status,
      priority: task.priority,
      due_date: task.due_date || '',
      start_date: task.start_date || '',
      is_milestone: task.is_milestone ?? false,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function changeStatus(task, status) {
    if(role==='helper'){const r=await supabase.rpc('update_assigned_task',{p_task:task.id,p_status:status}); if(r.error)setError(r.error.message);else await loadTasks();return;}
    setError('');

    const { data, error } = await supabase
      .from('build_tasks')
      .update({
        status,
        completed_at:
          status === 'completed'
            ? new Date().toISOString()
            : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', task.id)
      .select();

    if (error || !data?.length) {
      setError(error?.message || 'Status update was not saved.');
    } else {
      await loadTasks();
    }
  }

  async function deleteTask(task) {
    if (!window.confirm(`Delete "${task.title}"?`)) return;

    setError('');

    const { data, error } = await supabase
      .from('build_tasks')
      .delete()
      .eq('id', task.id)
      .select();

    if (error || !data?.length) {
      setError(error?.message || 'Task was not deleted.');
    } else {
      if (editingId === task.id) resetForm();
      await loadTasks();
    }
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setError(error.message);
    } else {
      navigate('/login', { replace: true });
    }
  }

  const completed = tasks.filter(
    task => task.status === 'completed'
  ).length;

  const blocked = tasks.filter(
    task => task.status === 'blocked'
  ).length;

  const progress = tasks.length
    ? Math.round((completed / tasks.length) * 100)
    : 0;

  if (loading) {
    return <main className="hq">Loading Build HQ...</main>;
  }

  const upcoming = tasks.filter(t => t.due_date && t.status !== 'completed')
    .sort((a, b) => a.due_date.localeCompare(b.due_date)).slice(0, 6);

  return (
    <div className="hq-shell">
      <BuildHQSidebar onSignOut={signOut} role={role} />
      <main className="hq hq-main">
        <div className="hq-heading">
          <div>
            <div className="eyebrow">STEEL SYNDICATE MOTORSPORTS</div>
            <h1>{({overview:'BUILD OVERVIEW',tasks:'BUILD TASKS',timeline:'BUILD TIMELINE',compliance:'ARA COMPLIANCE',parts:'PARTS & BUDGET',photos:'PHOTO MANAGER',videos:'VIDEO MANAGER',analytics:'VISITOR ANALYTICS',journal:'BUILD JOURNAL',homepage:'HOMEPAGE SETTINGS',team:'TEAM',logbook:'VEHICLE LOGBOOK',events:'COMPETITION',inventory:'SERVICE INVENTORY',paddock:'PADDOCK MODERATION'})[section] || 'BUILD HQ'}</h1>
            <p>2016 Ford Fiesta ST · Car #52 · ARA Limited 2WD</p>
          </div>
        </div>
        {error && <div role="alert" className="hq-error">{error}</div>}

        {section === 'overview' && (
          <>
            <div className="hq-stats">
              <div><span>TOTAL TASKS</span><strong>{tasks.length}</strong></div>
              <div><span>COMPLETED</span><strong>{completed}</strong></div>
              <div><span>BLOCKED</span><strong>{blocked}</strong></div>
              <div><span>PROGRESS</span><strong>{progress}%</strong></div>
            </div>
            <div className="hq-progress"><div style={{ width: `${progress}%` }} /></div>
            <section className="hq-panel hq-quick-panel">
              <h2>QUICK ACTIONS</h2>
              <div className="hq-quick-actions">
                {[["photos", "Upload photos"], ["tasks", "Update tasks"], ["parts", "Parts & expenses"], ["journal", "Build update"]].map(([route, title]) => <button key={route} type="button" onClick={() => navigate(`/hq/${route}`)}>{title}</button>)}
              </div>
            </section>
            <section className="hq-panel">
              <h2>UPCOMING TASKS</h2>
              {upcoming.length === 0 ? <p>No upcoming dated tasks.</p> : (
                <div className="hq-task-list">
                  {upcoming.map(task => (
                    <article className="hq-task" key={task.id}>
                      <div className="hq-task-details">
                        <h3>{task.title}</h3><small>Due: {task.due_date}</small>
                      </div>
                    </article>
                  ))}
                </div>
              )}
              <button type="button" className="hq-secondary" onClick={() => navigate('/hq/tasks')}>VIEW ALL TASKS</button>
            </section>
            <section className="hq-panel">
              <h2>PROJECT TARGET</h2>
              <p>February 15, 2027 — stage rally build readiness target.</p>
              <p>Use the sidebar to manage tasks, timeline, compliance, and parts separately.</p>
            </section>
          </>
        )}

        {section === 'tasks' && (
          <>
      <section className="hq-panel">
        <h2>{editingId ? 'EDIT TASK' : 'ADD BUILD TASK'}</h2>

        <form onSubmit={saveTask} className="hq-form">
          <label>
            Task title
            <input
              required
              maxLength={200}
              value={form.title}
              onChange={e => updateForm('title', e.target.value)}
              placeholder="Example: Complete roll cage CAD design"
            />
          </label>

          <label>
            Description
            <textarea
              rows="3"
              value={form.description}
              onChange={e => updateForm('description', e.target.value)}
              placeholder="Details, measurements, materials, or notes"
            />
          </label>

          <div className="hq-form-grid">
            <label>
              Category
              <select
                value={form.category}
                onChange={e => updateForm('category', e.target.value)}
              >
                {categories.map(value => (
                  <option key={value} value={value}>{label(value)}</option>
                ))}
              </select>
            </label>

            <label>
              Priority
              <select
                value={form.priority}
                onChange={e => updateForm('priority', e.target.value)}
              >
                {['low', 'medium', 'high', 'critical'].map(value => (
                  <option key={value} value={value}>{label(value)}</option>
                ))}
              </select>
            </label>

            <label>
              Status
              <select
                value={form.status}
                onChange={e => updateForm('status', e.target.value)}
              >
                {statuses.map(value => (
                  <option key={value} value={value}>{label(value)}</option>
                ))}
              </select>
            </label>

            <label>
              Due date
              <input
                type="date"
                value={form.due_date}
                onChange={e => updateForm('due_date', e.target.value)}
              />
            </label>

            <label>
            Start date
             <input
               type="date"
               value={form.start_date}
               onChange={e => updateForm('start_date', e.target.value)}
             />
            </label>

            <label className="hq-checkbox">
            <input
                type="checkbox"
                checked={form.is_milestone}
                onChange={e => updateForm('is_milestone', e.target.checked)}
            />
            Major build milestone
            </label>
          </div>

<label>
  Prerequisite Tasks
  <select
    multiple
    value={selectedDependencies}
    onChange={event => {
      const selected = Array.from(
        event.target.selectedOptions,
        option => option.value
      );
      setSelectedDependencies(selected);
    }}
    size={Math.min(Math.max(tasks.length, 2), 6)}
  >
    {tasks
      .filter(task => task.id !== editingId)
      .map(task => (
        <option key={task.id} value={task.id}>
          {task.title}
        </option>
      ))}
  </select>
  <small>
    Hold Ctrl to select multiple prerequisite tasks.
  </small>
</label>
          <div className="hq-actions">
            <button type="submit" disabled={saving}>
              {saving ? 'SAVING...' : editingId ? 'SAVE CHANGES' : 'CREATE TASK'}
            </button>
            {editingId && (
              <button type="button" className="hq-secondary" onClick={resetForm}>
                CANCEL
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="hq-panel">
        <h2>BUILD TASKS</h2>

        {tasks.length === 0 && (
          <p>No tasks yet. Create your first task above.</p>
        )}

        <div className="hq-task-list">
          {tasks.map(task => (
            <article key={task.id} className="hq-task">
              <div className="hq-task-details">
                <div className="hq-task-meta">
                  <span>{label(task.category)}</span>
                  <span className={`priority-${task.priority}`}>
                    {label(task.priority)}
                  </span>
                </div>
                <h3>{task.title}</h3>
                {task.description && <p>{task.description}</p>}
                {task.due_date && (
                  <small>Due: {task.due_date}</small>
                )}
              </div>

              <div className="hq-task-controls">
                <select
                  aria-label={`Status for ${task.title}`}
                  value={task.status}
                  onChange={e => changeStatus(task, e.target.value)}
                >
                  {statuses.map(value => (
                    <option key={value} value={value}>{label(value)}</option>
                  ))}
                </select>
                <button className="hq-secondary" onClick={() => editTask(task)}>
                  EDIT
                </button>
                <button className="hq-danger" onClick={() => deleteTask(task)}>
                  DELETE
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

          </>
        )}
        {section === 'timeline' && <BuildTimeline tasks={tasks} dependencies={dependencies} />}
        {section === 'parts' && <PartsBudget />}
        {section === 'photos' && <PhotoManager />}
        {section === 'videos' && (role === 'admin' ? <VideoManager/> : <p>Administrator access required.</p>)}
        {section === 'analytics' && (role === 'admin' ? <AnalyticsDashboard/> : <p>Administrator access required.</p>)}
        {section === 'compliance' && <ComplianceDashboard />}
        {section === 'journal' && <BuildJournal />}
        {section === 'homepage' && <HomepageSettings />}
        {section === 'paddock' && (role === 'admin' ? <PaddockModeration/> : <p>Administrator access required.</p>)}
        {section === 'team' && <CrewManager tasks={tasks} user={user} />}
        {['logbook','events','inventory'].includes(section) && <RallyOperations key={section} section={section} role={role}/>}
        {!['overview','tasks','timeline','parts','photos','compliance','journal','homepage','team','logbook','events','inventory','paddock','videos','analytics'].includes(section) && <section className="hq-panel"><h2>Page not found</h2><button onClick={() => navigate('/hq')}>Return to Overview</button></section>}
      </main>
    </div>
  );
}
