export type TaskStatus = 'overdue' | 'today' | 'upcoming' | 'done' | 'none'

export interface Task {
  id: number
  title: string
  subject: string
  dueDate: string | null
  done: boolean
  status: TaskStatus
  createdAt: string
  updatedAt: string
}

export interface TaskInput {
  title: string
  subject: string
  dueDate: string | null
}

export type TaskPatch = Partial<TaskInput> & { done?: boolean }

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: init.body === undefined ? undefined : { 'Content-Type': 'application/json' },
  })

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null
    throw new ApiError(response.status, payload?.error ?? `Request failed (${response.status})`)
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export async function listTasks(): Promise<Task[]> {
  const data = await request<{ tasks: Task[] }>('/api/tasks')
  return data.tasks
}

export async function createTask(input: TaskInput): Promise<Task> {
  const data = await request<{ task: Task }>('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return data.task
}

export async function updateTask(id: number, patch: TaskPatch): Promise<Task> {
  const data = await request<{ task: Task }>(`/api/tasks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
  return data.task
}

export async function deleteTask(id: number): Promise<void> {
  await request<void>(`/api/tasks/${id}`, { method: 'DELETE' })
}

export interface Weather {
  temperature: number
  feelsLike: number | null
  windSpeed: number
  humidity: number
  weatherCode: number
  description: string
  minTemperature: number
  maxTemperature: number
  observedAt: string
  timezone: string
}

/** Today's weather for Marseille, proxied by the API from Open-Meteo. */
export async function getWeather(): Promise<Weather> {
  const data = await request<{ weather: Weather }>('/api/weather')
  return data.weather
}
