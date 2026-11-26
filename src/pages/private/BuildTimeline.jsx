
import React, { useState } from 'react';
import './BuildTimeline.css';
import { analyzeSchedule } from '../../lib/scheduleAnalysis';
import { analyzeCriticalPath } from '../../lib/criticalPathAnalysis';

const DEADLINE = '2027-02-15';

function formatDate(value) {
  if (!value) return 'Not scheduled';

  return new Date(`${value.slice(0, 10)}T12:00:00`)
    .toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
}

export default function BuildTimeline({ tasks = [], dependencies = [] }) {
  const [filter, setFilter] = useState('all');

  // Analyze overdue tasks and scheduling conflicts.
  const scheduleIssues = analyzeSchedule(tasks, dependencies);

  const overdueCount = scheduleIssues.filter(
    issue => issue.type === 'overdue'
  ).length;

  const conflictCount = scheduleIssues.filter(
    issue => issue.type === 'schedule_conflict'
  ).length;

  // Analyze dependency chains and deadline risk.
  const criticalPath = analyzeCriticalPath(
    tasks,
    dependencies,
    DEADLINE
  );

  const analysisError = criticalPath.error;

  const criticalTaskCount = criticalPath.criticalTasks.length;

  const disconnectedTasks = criticalPath.disconnectedTasks || [];
  const unscheduledTasks = criticalPath.unscheduledTasks || [];

  // Consolidated diagnostic output.
  console.log('BUILD HQ CRITICAL PATH DIAGNOSTICS:', {
    error: analysisError,
    taskCount: tasks.length,
    dependencyCount: dependencies.length,
    connectedTasks: criticalPath.tasks.length,
    disconnectedTasks: disconnectedTasks.length,
    disconnectedTaskNames: disconnectedTasks.map(
      task => task.title
    ),
    unscheduledTaskNames: unscheduledTasks.map(
      task => task.title
    ),
    deadlineVarianceDays: criticalPath.deadlineVarianceDays,
    criticalTaskCount,
  });

  // Build a lookup for dependency status checks.
  const taskById = new Map(
    tasks.map(task => [task.id, task])
  );

  const scheduledTasks = tasks
    .filter(task => task.due_date)
    .filter(task => {
      if (filter === 'milestones') {
        return task.is_milestone;
      }

      if (filter === 'blocked') {
        return dependencies.some(dep =>
          dep.task_id === task.id &&
          taskById.get(dep.depends_on_task_id)?.status !== 'completed'
        );
      }

      return true;
    })
    .sort((a, b) => a.due_date.localeCompare(b.due_date));

  const blockedIds = new Set(
    dependencies
      .filter(dep =>
        taskById.get(dep.depends_on_task_id)?.status !== 'completed'
      )
      .map(dep => dep.task_id)
  );

  return (
    <section className="timeline-panel">

      {/* Timeline Header */}
      <div className="timeline-header">
        <div>
          <h2>BUILD TIMELINE</h2>
          <p>Fiesta ST #52 — Stage Rally Preparation</p>
        </div>

        <div className="timeline-deadline">
          TARGET COMPLETION
          <strong>{formatDate(DEADLINE)}</strong>
        </div>
      </div>

      {/* Schedule Health Summary */}
      <div className="schedule-health">
        <div className="schedule-health-stat">
          <strong>{overdueCount}</strong>
          <span>Overdue Tasks</span>
        </div>

        <div className="schedule-health-stat">
          <strong>{conflictCount}</strong>
          <span>Scheduling Conflicts</span>
        </div>
      </div>

      {/* Schedule Warnings */}
      {scheduleIssues.length > 0 && (
        <details className="schedule-issues">
          <summary>
            View {scheduleIssues.length} Schedule Warnings
          </summary>

          <div className="schedule-issues-list">
            {scheduleIssues.map((issue, index) => (
              <div
                key={`${issue.taskId}-${issue.type}-${index}`}
                className={`schedule-issue ${issue.type}`}
              >
                {issue.message}
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Critical Path and Deadline Risk */}
      <div className="critical-path-summary">
        <div className="critical-path-stat">
          <strong>
            {criticalPath.daysRemaining ?? '—'}
          </strong>
          <span>Days Until Deadline</span>
        </div>

        <div className="critical-path-stat">
          <strong>
            {analysisError ? '—' : criticalTaskCount}
          </strong>
          <span>Tasks With 7 Days or Less Slack</span>
        </div>
      </div>

      {/* Critical Path Error */}
      {analysisError && (
        <p className="critical-path-error" role="alert">
          Critical-path analysis unavailable: {analysisError}
        </p>
      )}

      {/* Unscheduled Task Warning */}
      {unscheduledTasks.length > 0 && (
        <details className="critical-path-details">
          <summary>
            {unscheduledTasks.length} Tasks Missing Schedule Dates
          </summary>

          <div className="critical-path-list">
            {unscheduledTasks.map(task => (
              <div className="critical-path-item" key={task.id}>
                <strong>{task.title}</strong>
                <span>
                  Missing start date or due date
                </span>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Disconnected Task Warning */}
      {disconnectedTasks.length > 0 && (
        <details className="critical-path-details">
          <summary>
            {disconnectedTasks.length} Tasks Not Connected
            to Final Readiness Milestone
          </summary>

          <div className="critical-path-list">
            {disconnectedTasks.map(task => (
              <div className="critical-path-item" key={task.id}>
                <strong>{task.title}</strong>
                <span>
                  Excluded from critical-path calculation
                </span>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Critical and Near-Critical Tasks */}
      {!analysisError && criticalTaskCount > 0 && (
        <details className="critical-path-details">
          <summary>
            View {criticalTaskCount} Critical / Near-Critical Tasks
          </summary>

          <div className="critical-path-list">
            {criticalPath.criticalTasks.map(task => (
              <div
                className="critical-path-item"
                key={task.id}
              >
                <strong>{task.title}</strong>
                <span>
                  {task.slackDays} days estimated slack
                </span>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Task Filters */}
      <div className="timeline-filters">
        {[
          ['all', 'All Tasks'],
          ['milestones', 'Milestones'],
          ['blocked', 'Blocked'],
        ].map(([value, filterLabel]) => (
          <button
            key={value}
            type="button"
            className={filter === value ? 'active' : ''}
            onClick={() => setFilter(value)}
          >
            {filterLabel}
          </button>
        ))}
      </div>

      {/* Timeline Task List */}
      <div className="timeline-list">
        {scheduledTasks.length === 0 && (
          <p>No scheduled tasks match this filter.</p>
        )}

        {scheduledTasks.map(task => {
          const blocked = blockedIds.has(task.id);
          const completed = task.status === 'completed';

          return (
            <div
              className={`timeline-item ${completed ? 'completed' : ''}`}
              key={task.id}
            >
              <div className="timeline-date">
                {formatDate(task.due_date)}
              </div>

              <div className="timeline-marker">
                <span />
              </div>

              <div className="timeline-content">
                <h3>
                  {task.title}

                  {task.is_milestone && (
                    <span className="timeline-tag">
                      MILESTONE
                    </span>
                  )}
                </h3>

                <p>
                  {task.start_date
                    ? `${formatDate(task.start_date)} – ${formatDate(task.due_date)}`
                    : `Due ${formatDate(task.due_date)}`}
                </p>

                <div className="timeline-status">
                  <span>
                    {task.status.replaceAll('_', ' ')}
                  </span>

                  {blocked && !completed && (
                    <span className="timeline-blocked">
                      Blocked
                    </span>
                  )}

                  {completed && (
                    <span className="timeline-complete">
                      Complete
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
