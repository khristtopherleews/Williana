import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { auth, createUserWithEmailAndPassword } from '../firebase'

export default function CriarConta() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    if (!email.trim() || !password.trim()) {
      setMessage('Informe e-mail e senha')
      return
    }
    if (password !== confirm) {
      setMessage('As senhas não conferem')
      return
    }
    try {
      setLoading(true)
      await createUserWithEmailAndPassword(auth, email.trim(), password)
      setMessage('Conta criada com sucesso. Redirecionando...')
      setTimeout(() => navigate('/login', { replace: true }), 1000)
    } catch (err) {
      setMessage('Falha ao criar conta: ' + (err?.message || 'tente novamente'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mx-auto max-w-md px-4 py-10">
      <h2 className="text-2xl font-semibold mb-6">Criar Conta (temporária)</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="E-mail" className="w-full border rounded p-2 focus:ring-2 focus:ring-secondary" />
        <input type="password" value={password} onChange={(e)=>setPassword(e.target.value)} placeholder="Senha" className="w-full border rounded p-2 focus:ring-2 focus:ring-secondary" />
        <input type="password" value={confirm} onChange={(e)=>setConfirm(e.target.value)} placeholder="Confirmar senha" className="w-full border rounded p-2 focus:ring-2 focus:ring-secondary" />
        <button type="submit" className="w-full btn-login font-semibold px-4 py-2 rounded transition" disabled={loading}>
          {loading ? 'Criando...' : 'Criar conta'}
        </button>
      </form>
      {message && <p className="mt-3 text-sm text-gray-600" aria-live="polite">{message}</p>}
      <p className="mt-4 text-xs text-gray-500">Página temporária de cadastro. Após criar, acesse o login.</p>
    </section>
  )
}