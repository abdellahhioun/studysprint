import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Task } from '../api'
import { mockFetch } from '../test/fetchMock'
import TasksPage from './TasksPage'

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 1,
    title: 'Read chapter 4',
    subject: 'Biology',
    dueDate: '2026-03-10',
    done: false,
    status: 'upcoming',
    createdAt: '2026-03-01T10:00:00Z',
    updatedAt: '2026-03-01T10:00:00Z',
    ...overrides,
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('TasksPage', () => {
  it('lists tasks loaded from the API', async () => {
    mockFetch({
      body: {
        tasks: [
          makeTask(),
          makeTask({ id: 2, title: 'Past paper', subject: 'Maths', dueDate: '2026-03-01' }),
        ],
      },
    })

    render(<TasksPage />)

    expect(await screen.findByText('Read chapter 4')).toBeInTheDocument()
    expect(screen.getByText('Past paper')).toBeInTheDocument()
    expect(screen.getByText('Biology')).toBeInTheDocument()
    expect(screen.getByText('2 open tasks · 0 done')).toBeInTheDocument()
  })

  it('creates a task and shows it in the list', async () => {
    const fetchMock = mockFetch(
      { body: { tasks: [] } },
      {
        status: 201,
        body: {
          task: makeTask({ id: 7, title: 'Revise mitosis', dueDate: null, status: 'none' }),
        },
      },
    )

    render(<TasksPage />)
    await screen.findByText(/Nothing due/)

    await userEvent.type(screen.getByLabelText('Title'), 'Revise mitosis')
    await userEvent.type(screen.getByLabelText('Subject'), 'Biology')
    await userEvent.click(screen.getByRole('button', { name: 'Add task' }))

    expect(await screen.findByText('Revise mitosis')).toBeInTheDocument()

    const createCall = fetchMock.mock.calls[1]
    expect(createCall?.[0]).toBe('/api/tasks')
    expect(createCall?.[1]?.method).toBe('POST')
    expect(JSON.parse(String(createCall?.[1]?.body))).toEqual({
      title: 'Revise mitosis',
      subject: 'Biology',
      dueDate: null,
    })
  })

  it('marks a task as done', async () => {
    const fetchMock = mockFetch(
      { body: { tasks: [makeTask()] } },
      { body: { task: makeTask({ done: true, status: 'done' }) } },
    )

    render(<TasksPage />)

    await userEvent.click(await screen.findByLabelText('Mark Read chapter 4 as done'))

    await waitFor(() => {
      expect(screen.getByLabelText('Mark Read chapter 4 as not done')).toBeChecked()
    })
    expect(fetchMock.mock.calls[1]?.[0]).toBe('/api/tasks/1')
    expect(fetchMock.mock.calls[1]?.[1]?.method).toBe('PATCH')
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({ done: true })
  })

  it('deletes a task', async () => {
    const fetchMock = mockFetch({ body: { tasks: [makeTask()] } }, { status: 204 })

    render(<TasksPage />)
    await screen.findByText('Read chapter 4')

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

    await waitFor(() => {
      expect(screen.queryByText('Read chapter 4')).not.toBeInTheDocument()
    })
    expect(fetchMock.mock.calls[1]?.[0]).toBe('/api/tasks/1')
    expect(fetchMock.mock.calls[1]?.[1]?.method).toBe('DELETE')
  })

  it('edits a task in place', async () => {
    const fetchMock = mockFetch(
      { body: { tasks: [makeTask()] } },
      { body: { task: makeTask({ title: 'Read chapter 5', subject: 'Chemistry' }) } },
    )

    render(<TasksPage />)
    await screen.findByText('Read chapter 4')

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))

    const editForm = screen.getByRole('form', { name: 'Edit Read chapter 4' })

    const titleInput = within(editForm).getByLabelText('Title')
    await userEvent.clear(titleInput)
    await userEvent.type(titleInput, 'Read chapter 5')

    const subjectInput = within(editForm).getByLabelText('Subject')
    await userEvent.clear(subjectInput)
    await userEvent.type(subjectInput, 'Chemistry')

    await userEvent.click(within(editForm).getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Read chapter 5')).toBeInTheDocument()
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({
      title: 'Read chapter 5',
      subject: 'Chemistry',
      dueDate: '2026-03-10',
    })
  })

  it('surfaces API validation errors', async () => {
    mockFetch(
      { body: { tasks: [] } },
      { status: 400, body: { error: 'subject is required' } },
    )

    render(<TasksPage />)
    await screen.findByText(/Nothing due/)

    await userEvent.type(screen.getByLabelText('Title'), 'No subject')
    await userEvent.click(screen.getByRole('button', { name: 'Add task' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('subject is required')
  })
})
