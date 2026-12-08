import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import BatchProgress from '@/components/batch/BatchProgress'

const items = [
  { url: 'https://a.example', status: 'success' as const },
  { url: 'https://b.example', status: 'processing' as const },
]

describe('BatchProgress elapsed time', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('keeps counting while no item changes status', () => {
    render(<BatchProgress items={items} currentIndex={1} startTime={Date.now()} />)
    expect(screen.getByText('0s')).toBeTruthy()

    act(() => {
      vi.advanceTimersByTime(3000)
    })

    expect(screen.getByText('3s')).toBeTruthy()
  })

  it('shows 0s when the batch has not started', () => {
    render(<BatchProgress items={items} currentIndex={0} />)
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.getByText('0s')).toBeTruthy()
  })
})
