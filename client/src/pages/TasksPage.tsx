import { useEffect, useMemo, useState } from 'react'
import { createTask, deleteTask, listTasks, updateTask, type Task } from '../api'
import { TaskItem, type TaskDraft } from '../components/TaskItem'

const EMPTY_DRAFT = { title: '', subject: '', dueDate: '' }

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong'
}

/** Open tasks first, by due date (undated last), then done tasks. */
function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1
    if (a.dueDate === null && b.dueDate !== null) return 1
    if (a.dueDate !== null && b.dueDate === null) return -1
    if (a.dueDate !== null && b.dueDate !== null && a.dueDate !== b.dueDate) {
      return a.dueDate < b.dueDate ? -1 : 1
    }
    return a.id - b.id
  })
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [draft, setDraft] = useState(EMPTY_DRAFT)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    listTasks()
      .then((loaded) => {
        if (!cancelled) setTasks(loaded)
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(errorMessage(cause))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const ordered = useMemo(() => sortTasks(tasks), [tasks])
  const open = ordered.filter((task) => !task.done)
  const done = ordered.filter((task) => task.done)

  const subjects = useMemo(
    () => [...new Set(tasks.map((task) => task.subject))].sort((a, b) => a.localeCompare(b)),
    [tasks],
  )

  function replace(updated: Task) {
    setTasks((current) => current.map((task) => (task.id === updated.id ? updated : task)))
  }

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    try {
      const created = await createTask({
        title: draft.title.trim(),
        subject: draft.subject.trim(),
        dueDate: draft.dueDate === '' ? null : draft.dueDate,
      })
      setTasks((current) => [...current, created])
      setDraft(EMPTY_DRAFT)
    } catch (cause) {
      setError(errorMessage(cause))
    }
  }

  async function handleToggle(task: Task) {
    setError(null)
    try {
      replace(await updateTask(task.id, { done: !task.done }))
    } catch (cause) {
      setError(errorMessage(cause))
    }
  }

  async function handleSave(task: Task, values: TaskDraft) {
    setError(null)
    try {
      replace(await updateTask(task.id, values))
    } catch (cause) {
      setError(errorMessage(cause))
    }
  }

  async function handleDelete(task: Task) {
    setError(null)
    try {
      await deleteTask(task.id)
      setTasks((current) => current.filter((item) => item.id !== task.id))
    } catch (cause) {
      setError(errorMessage(cause))
    }
  }

  return (
    <main className="page">
      <header className="page__header">
        <h1>StudySprint</h1>
        <p className="page__tagline">
          {open.length} open {open.length === 1 ? 'task' : 'tasks'} · {done.length} done
        </p>
      </header>

      <form className="card task-form" onSubmit={handleCreate}>
        <div className="field">
          <label htmlFor="new-title">Title</label>
          <input
            id="new-title"
            placeholder="Read chapter 4"
            value={draft.title}
            onChange={(event) => setDraft({ ...draft, title: event.target.value })}
          />
        </div>

        <div className="field">
          <label htmlFor="new-subject">Subject</label>
          <input
            id="new-subject"
            placeholder="Biology"
            list="subject-options"
            value={draft.subject}
            onChange={(event) => setDraft({ ...draft, subject: event.target.value })}
          />
          <datalist id="subject-options">
            {subjects.map((subject) => (
              <option key={subject} value={subject} />
            ))}
          </datalist>
        </div>

        <div className="field">
          <label htmlFor="new-due">Due date</label>
          <input
            id="new-due"
            type="date"
            value={draft.dueDate}
            onChange={(event) => setDraft({ ...draft, dueDate: event.target.value })}
          />
        </div>

        <button type="submit" className="button button--primary">
          Add task
        </button>
      </form>

      {error !== null && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="muted">Loading tasks…</p>
      ) : (
        <div className="columns">
          <section className="card" aria-labelledby="open-heading">
            <h2 id="open-heading">To do</h2>
            {open.length === 0 ? (
              <p className="muted">Nothing due. Add your first task above.</p>
            ) : (
              <ul className="task-list">
                {open.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onToggle={handleToggle}
                    onDelete={handleDelete}
                    onSave={handleSave}
                  />
                ))}
              </ul>
            )}
          </section>

          <section className="card" aria-labelledby="done-heading">
            <h2 id="done-heading">Done</h2>
            {done.length === 0 ? (
              <p className="muted">Finished tasks land here.</p>
            ) : (
              <ul className="task-list">
                {done.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onToggle={handleToggle}
                    onDelete={handleDelete}
                    onSave={handleSave}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </main>
  )
}
