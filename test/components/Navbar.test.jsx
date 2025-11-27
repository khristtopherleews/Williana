import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import Navbar from '../../src/components/Navbar'
import { AuthProvider } from '../../src/hooks/useAuth'

const renderWithProviders = (component) => {
  return render(
    <AuthProvider>
      <BrowserRouter>{component}</BrowserRouter>
    </AuthProvider>
  )
}

describe('Navbar', () => {
  it('renders the brand name', () => {
    renderWithProviders(<Navbar />)
    expect(screen.getByText('WM Locação')).toBeInTheDocument()
  })

  it('renders navigation links', () => {
    renderWithProviders(<Navbar />)
    expect(screen.getByText('Home')).toBeInTheDocument()
    expect(screen.getByText('Kits')).toBeInTheDocument()
    expect(screen.getByText('Login')).toBeInTheDocument()
  })

  it('renders Instagram link', () => {
    renderWithProviders(<Navbar />)
    const instagramLink = screen.getByRole('link', { name: /instagram/i })
    expect(instagramLink).toBeInTheDocument()
    expect(instagramLink).toHaveAttribute('href', 'https://www.instagram.com/wm_locacao_de_roupa_de_cama')
  })

  it('has accessible menu button', () => {
    renderWithProviders(<Navbar />)
    const menuButton = screen.getByRole('button', { name: /abrir menu/i })
    expect(menuButton).toBeInTheDocument()
  })
})