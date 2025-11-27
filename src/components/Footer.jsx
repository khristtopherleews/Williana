import { MessageCircle } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="mt-8 bg-midnight text-white">
      <div className="mx-auto max-w-6xl px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <nav className="flex flex-wrap gap-2 text-xs sm:text-sm">
          <a href="/" className="hover:text-sunshine">Home</a>
          <a href="/kits" className="hover:text-secondary">Kits</a>
          <a href="/contato" className="hover:text-accent">Contato</a>
          <a href="https://www.instagram.com/wm_locacao_de_roupa_de_cama" target="_blank" rel="noreferrer" className="hover:text-pink-400">Instagram</a>
        </nav>
        <p className="text-xs sm:text-sm text-gray-300">© {new Date().getFullYear()} WM Locação</p>
      </div>
      <a
        href="https://wa.me/5564993162990"
        target="_blank"
        rel="noreferrer"
        aria-label="Fale no WhatsApp"
        className="fixed bottom-3 right-3 bg-leafy text-white px-2 py-2 rounded-full shadow-lg hover:bg-green-600 whatsapp-fab flex items-center gap-2"
      >
        <MessageCircle size={18} />
        <span className="hidden sm:inline">Fale no WhatsApp</span>
      </a>
    </footer>
  )
}