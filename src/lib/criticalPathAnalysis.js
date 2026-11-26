
const DAY_MS = 86400000;

function parseDay(value) {
  if (!value) return null;

  const [year, month, day] = value.slice(0, 10)
    .split('-')
    .map(Number);

  const timestamp = Date.UTC(year, month - 1, day);

  return Number.isFinite(timestamp)
    ? Math.floor(timestamp / DAY_MS)
    : null;
}

export function analyzeCriticalPath(
  tasks,
  dependencies,
  deadline = '2027-02-15'
) {
  const finishId = tasks.find(
    task => task.import_key === 'SSM-040'
  )?.id;

  const deadlineDay = parseDay(deadline);

  const emptyResult = error => ({
    error,
    tasks: [],
    criticalTasks: [],
    daysRemaining: null,
    projectedFinishDay: null,
    deadlineVarianceDays: null,
    unscheduledTasks: [],
    disconnectedTasks: [],
  });

  if (!finishId) {
    return emptyResult('Final milestone SSM-040 was not found.');
  }

  if (deadlineDay === null) {
    return emptyResult('Invalid project deadline.');
  }

  const taskMap = new Map(tasks.map(task => [task.id, task]));
  const predecessors = new Map();
  const successors = new Map();

  for (const task of tasks) {
    predecessors.set(task.id, []);
    successors.set(task.id, []);
  }

  for (const dep of dependencies) {
    if (
      !taskMap.has(dep.task_id) ||
      !taskMap.has(dep.depends_on_task_id)
    ) continue;

    predecessors.get(dep.task_id)
      .push(dep.depends_on_task_id);

    successors.get(dep.depends_on_task_id)
      .push(dep.task_id);
  }

  // Find all tasks that lead to the final milestone.
  const connected = new Set();
  const stack = [finishId];

  while (stack.length) {
    const id = stack.pop();
    if (connected.has(id)) continue;

    connected.add(id);

    for (const predecessor of predecessors.get(id)) {
      stack.push(predecessor);
    }
  }

  const disconnectedTasks = tasks.filter(
    task => !connected.has(task.id)
  );

  const activeTasks = tasks.filter(
    task => connected.has(task.id)
  );

  const unscheduledTasks = activeTasks.filter(
    task => !task.start_date || !task.due_date
  );

  // Do not report a reliable critical path if dates are missing.
  if (unscheduledTasks.length) {
    return {
      ...emptyResult(
        'Some tasks on the final milestone path lack dates.'
      ),
      unscheduledTasks,
      disconnectedTasks,
    };
  }

  const indegree = new Map(
    activeTasks.map(task => [
      task.id,
      predecessors.get(task.id)
        .filter(id => connected.has(id)).length,
    ])
  );

  const queue = activeTasks
    .filter(task => indegree.get(task.id) === 0)
    .map(task => task.id);

  const order = [];

  for (let i = 0; i < queue.length; i++) {
    const id = queue[i];
    order.push(id);

    for (const next of successors.get(id)) {
      if (!connected.has(next)) continue;

      indegree.set(next, indegree.get(next) - 1);

      if (indegree.get(next) === 0) {
        queue.push(next);
      }
    }
  }

  if (order.length !== activeTasks.length) {
    return emptyResult('Circular dependencies detected.');
  }

  const duration = new Map();
  const earliestStart = new Map();
  const earliestFinish = new Map();

  // Forward pass: earliest achievable dates.
  for (const id of order) {
    const task = taskMap.get(id);
    const plannedStart = parseDay(task.start_date);
    const plannedFinish = parseDay(task.due_date);

    if (
      plannedStart === null ||
      plannedFinish === null ||
      plannedFinish < plannedStart
    ) {
      return emptyResult(
        `Invalid dates for task: ${task.title}`
      );
    }

    const days = plannedFinish - plannedStart + 1;
    duration.set(id, days);

    let start = plannedStart;

    for (const predecessor of predecessors.get(id)) {
      if (!connected.has(predecessor)) continue;

      start = Math.max(
        start,
        earliestFinish.get(predecessor) + 1
      );
    }

    earliestStart.set(id, start);
    earliestFinish.set(id, start + days - 1);
  }

  // Backward pass: latest dates without delaying the deadline.
  const latestStart = new Map();
  const latestFinish = new Map();

  for (const id of [...order].reverse()) {
    const nextTasks = successors.get(id)
      .filter(next => connected.has(next));

    const finish = nextTasks.length
      ? Math.min(
          ...nextTasks.map(next => latestStart.get(next) - 1)
        )
      : deadlineDay;

    latestFinish.set(id, finish);
    latestStart.set(id, finish - duration.get(id) + 1);
  }

  const results = activeTasks.map(task => {
    const slackDays =
      latestStart.get(task.id) -
      earliestStart.get(task.id);

    return {
      ...task,
      earliestStartDay: earliestStart.get(task.id),
      earliestFinishDay: earliestFinish.get(task.id),
      latestStartDay: latestStart.get(task.id),
      latestFinishDay: latestFinish.get(task.id),
      slackDays,
      isCritical: slackDays <= 0,
    };
  });

  const now = new Date();
  const todayDay = Math.floor(
    Date.UTC(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    ) / DAY_MS
  );

  const projectedFinishDay = earliestFinish.get(finishId);

  return {
    error: null,
    tasks: results,
criticalTasks: results
  .filter(task =>
    task.status !== 'completed' &&
    task.slackDays <= 7
  )
  .sort((a, b) => a.slackDays - b.slackDays),
    daysRemaining: deadlineDay - todayDay,
    projectedFinishDay,
    deadlineVarianceDays: deadlineDay - projectedFinishDay,
    unscheduledTasks,
    disconnectedTasks,
  };
}
