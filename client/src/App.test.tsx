import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockFetch } from './test/fetchMock'
import App from './App'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('App', () => {
  it('renders the StudySprint heading', async () => {
    mockFetch({ body: { tasks: [] } })

    render(<App />)

    expect(screen.getByRole('heading', { name: 'StudySprint' })).toBeInTheDocument()
    expect(await screen.findByText(/Nothing due/)).toBeInTheDocument()
  })
})
