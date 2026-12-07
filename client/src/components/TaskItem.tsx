import { useState } from 'react'
import type { Task } from '../api'
import { formatDueDate } from '../lib/dates'
import { StatusBadge } from './StatusBadge'

export interface TaskDraft {
  title: string
  subject: string
  dueDate: string | null
}

export interface TaskItemProps {
  task: Task
  onToggle: (task: Task) => void
  onDelete: (task: Task) => void
  onSave: (task: Task, draft: TaskDraft) => void
}

export function TaskItem({ task, onToggle, onDelete, onSave }: TaskItemProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState({
    title: task.title,
    subject: task.subject,
    dueDate: task.dueDate ?? '',
  })

  const fieldId = (name: string) => `${name}-${task.id}`

  function startEditing() {
    setDraft({ title: task.title, subject: task.subject, dueDate: task.dueDate ?? '' })
    setEditing(true)
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (draft.title.trim() === '' || draft.subject.trim() === '') return

    onSave(task, {
      title: draft.title.trim(),
      subject: draft.subject.trim(),
      dueDate: draft.dueDate === '' ? null : draft.dueDate,
    })
    setEditing(false)
  }

  if (editing) {
    return (
      <li className="task task--editing">
        <form
          className="task__edit"
          aria-label={`Edit ${task.title}`}
          onSubmit={handleSubmit}
        >
          <div className="field">
            <label htmlFor={fieldId('edit-title')}>Title</label>
            <input
              id={fieldId('edit-title')}
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor={fieldId('edit-subject')}>Subject</label>
            <input
              id={fieldId('edit-subject')}
              value={draft.subject}
              onChange={(event) => setDraft({ ...draft, subject: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor={fieldId('edit-due')}>Due date</label>
            <input
              id={fieldId('edit-due')}
              type="date"
              value={draft.dueDate}
              onChange={(event) => setDraft({ ...draft, dueDate: event.target.value })}
            />
          </div>
          <div className="task__actions">
            <button type="submit" className="button button--primary">
              Save
            </button>
            <button type="button" className="button" onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </form>
      </li>
    )
  }

  // The API owns the status rule; the card only renders what it returns.
  const status = task.status

  return (
    <li className={`task${task.done ? ' task--done' : ''}`}>
      <input
        type="checkbox"
        className="task__check"
        checked={task.done}
        aria-label={`Mark ${task.title} as ${task.done ? 'not done' : 'done'}`}
        onChange={() => onToggle(task)}
      />

      <div className="task__body">
        <span className="task__title">{task.title}</span>
        <span className="task__meta">
          <span className="chip">{task.subject}</span>
          {task.dueDate ? (
            <span className="task__due">{formatDueDate(task.dueDate)}</span>
          ) : (
            <span className="task__due task__due--empty">No due date</span>
          )}
          <StatusBadge status={status} />
        </span>
      </div>

      <div className="task__actions">
        <button type="button" className="button" onClick={startEditing}>
          Edit
        </button>
        <button type="button" className="button button--danger" onClick={() => onDelete(task)}>
          Delete
        </button>
      </div>
    </li>
  )
}
