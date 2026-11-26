
export function analyzeSchedule(tasks, dependencies) {
  const taskMap = new Map(tasks.map(task => [task.id, task]));

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const parseDate = value => {
    if (!value) return null;

    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  };

  const issues = [];

  for (const task of tasks) {
    const dueDate = parseDate(task.due_date);

    if (
      dueDate &&
      dueDate < today &&
      task.status !== 'completed'
    ) {
      issues.push({
        taskId: task.id,
        type: 'overdue',
        severity: 'high',
        message: `Overdue: ${task.title}`,
      });
    }
  }

  for (const dependency of dependencies) {
    const task = taskMap.get(dependency.task_id);
    const prerequisite = taskMap.get(
      dependency.depends_on_task_id
    );

    if (!task || !prerequisite) continue;

    const taskStart = parseDate(task.start_date);
    const prerequisiteDue = parseDate(
      prerequisite.due_date
    );

    if (
      taskStart &&
      prerequisiteDue &&
      taskStart <= prerequisiteDue
    ) {
      issues.push({
        taskId: task.id,
        type: 'schedule_conflict',
        severity: 'medium',
        message:
          `${task.title} starts before ${prerequisite.title} ` +
          `is scheduled to finish.`,
      });
    }
  }

  return issues;
}
