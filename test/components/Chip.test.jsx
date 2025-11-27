import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import Chip from '../../src/components/Chip'

const renderWithRouter = (component) => {
  return render(<BrowserRouter>{component}</BrowserRouter>)
}

describe('Chip', () => {
  it('renders children text', () => {
    render(<Chip>Test Chip</Chip>)
    expect(screen.getByText('Test Chip')).toBeInTheDocument()
  })

  it('applies default classes', () => {
    render(<Chip>Test Chip</Chip>)
    const chip = screen.getByText('Test Chip')
    expect(chip).toHaveClass('chip')
  })

  it('applies active class when active prop is true', () => {
    render(<Chip active={true}>Active Chip</Chip>)
    const chip = screen.getByText('Active Chip')
    expect(chip).toHaveClass('chip', 'chip-active')
  })

  it('applies inactive class when active prop is false', () => {
    render(<Chip active={false}>Inactive Chip</Chip>)
    const chip = screen.getByText('Inactive Chip')
    expect(chip).toHaveClass('chip')
  })

  it('renders as clickable when onClick is provided', () => {
    const mockOnClick = vi.fn()
    render(<Chip onClick={mockOnClick}>Clickable Chip</Chip>)
    const chip = screen.getByRole('button', { name: 'Clickable Chip' })
    expect(chip).toBeInTheDocument()
  })

  it('renders as link when to prop is provided', () => {
    renderWithRouter(<Chip to="/test">Link Chip</Chip>)
    const link = screen.getByRole('link', { name: 'Link Chip' })
    expect(link).toBeInTheDocument()
    expect(link).toHaveAttribute('href', '/test')
  })
})