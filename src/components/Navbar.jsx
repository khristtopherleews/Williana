import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Instagram, Menu, LogOut, User, Settings, Users } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { signOut } from 'firebase/auth'
import { auth } from '../firebase'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const { user, userProfile, isAdmin, isPartner } = useAuth()

  const handleLogout = async () => {
    try {
      await signOut(auth)
      setOpen(false)
    } catch (error) {
      console.error('Erro ao fazer logout:', error)
    }
  }

  return (
    <header className="bg-gradient-to-r from-primary via-secondary to-sunshine text-white shadow gradient-navbar">
      <div className="mx-auto max-w-6xl px-4 py-2 flex items-center justify-between">
        <Link to="/" className="text-lg sm:text-xl font-semibold drop-shadow">WM Locação</Link>
        {/* Menu desktop */}
        <nav className="hidden sm:flex items-center gap-3">
          <Link to="/" className="px-2 py-1 rounded hover:bg-white/20 nav-hover-fallback transition">Home</Link>
          <Link to="/kits" className="px-2 py-1 rounded hover:bg-white/20 nav-hover-fallback transition">Kits</Link>

          {user ? (
            <>
              {/* Menu baseado no tipo de conta */}
              {isAdmin && (
                <>
                  <Link to="/painel" className="px-2 py-1 rounded hover:bg-white/20 nav-hover-fallback transition">Painel Admin</Link>
                  <Link to="/gerenciar-usuarios" className="px-2 py-1 rounded hover:bg-white/20 nav-hover-fallback transition flex items-center gap-1">
                    <Users size={16} />
                    Usuários
                  </Link>
                </>
              )}

              {isPartner && (
                <Link to="/portal-parceiro" className="px-2 py-1 rounded hover:bg-white/20 nav-hover-fallback transition">Portal Parceiro</Link>
              )}

              <Link to="/portal-cliente" className="px-2 py-1 rounded hover:bg-white/20 nav-hover-fallback transition flex items-center gap-1">
                <User size={16} />
                Meu Perfil
              </Link>

              <button
                onClick={handleLogout}
                className="px-2 py-1 rounded hover:bg-white/20 nav-hover-fallback transition flex items-center gap-1"
              >
                <LogOut size={16} />
                Sair
              </button>
            </>
          ) : (
            <Link to="/login" className="px-2 py-1 rounded hover:bg-white/20 nav-hover-fallback transition">Login</Link>
          )}

          <a href="https://www.instagram.com/wm_locacao_de_roupa_de_cama" target="_blank" rel="noreferrer" aria-label="Instagram" className="flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/20 nav-hover-fallback transition">
            <Instagram size={18} />
            <span className="hidden lg:inline">Instagram</span>
          </a>
        </nav>
        {/* Botão hamburger para mobile */}
        <button
          type="button"
          className="sm:hidden inline-flex items-center gap-2 px-2 py-1 rounded bg-white/10 hover:bg-white/20 transition"
          aria-label="Abrir menu"
          onClick={() => setOpen((v) => !v)}
        >
          <Menu size={18} />
          <span className="text-sm">Menu</span>
        </button>
      </div>
      {/* Dropdown do mobile */}
      {open && (
        <div className="sm:hidden px-4 pb-2">
          <div className="rounded-lg bg-white/10 backdrop-blur shadow-sm border border-white/20">
            <nav className="flex flex-col p-2 text-sm">
              <Link to="/" className="px-3 py-2 rounded hover:bg-white/20 nav-hover-fallback transition" onClick={() => setOpen(false)}>Home</Link>
              <Link to="/kits" className="px-3 py-2 rounded hover:bg-white/20 nav-hover-fallback transition" onClick={() => setOpen(false)}>Kits</Link>

              {user ? (
                <>
                  {isAdmin && (
                    <>
                      <Link to="/painel" className="px-3 py-2 rounded hover:bg-white/20 nav-hover-fallback transition" onClick={() => setOpen(false)}>Painel Admin</Link>
                      <Link to="/gerenciar-usuarios" className="px-3 py-2 rounded hover:bg-white/20 nav-hover-fallback transition flex items-center gap-2" onClick={() => setOpen(false)}>
                        <Users size={16} /> Usuários
                      </Link>
                    </>
                  )}

                  {isPartner && (
                    <Link to="/portal-parceiro" className="px-3 py-2 rounded hover:bg-white/20 nav-hover-fallback transition" onClick={() => setOpen(false)}>Portal Parceiro</Link>
                  )}

                  <Link to="/portal-cliente" className="px-3 py-2 rounded hover:bg-white/20 nav-hover-fallback transition flex items-center gap-2" onClick={() => setOpen(false)}>
                    <User size={16} /> Meu Perfil
                  </Link>

                  <button
                    onClick={handleLogout}
                    className="px-3 py-2 rounded hover:bg-white/20 nav-hover-fallback transition flex items-center gap-2 text-left"
                  >
                    <LogOut size={16} /> Sair
                  </button>
                </>
              ) : (
                <Link to="/login" className="px-3 py-2 rounded hover:bg-white/20 nav-hover-fallback transition" onClick={() => setOpen(false)}>Login</Link>
              )}

              <a href="https://www.instagram.com/wm_locacao_de_roupa_de_cama" target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-2 rounded hover:bg-white/20 nav-hover-fallback transition" onClick={() => setOpen(false)}>
                <Instagram size={18} /> Instagram
              </a>
            </nav>
          </div>
        </div>
      )}
    </header>
  )
}