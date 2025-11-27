import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { auth, signInWithEmailAndPassword, sendPasswordResetEmail, fetchSignInMethodsForEmail } from '../firebase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleReset = async () => {
    const emailTrimmed = email.trim()
    if (!emailTrimmed) {
      setMessage('Informe seu e-mail para redefinir a senha')
      return
    }
    setLoading(true)
    try {
      await sendPasswordResetEmail(auth, emailTrimmed)
      setMessage('E-mail de redefinição enviado! Verifique sua caixa de entrada.')
    } catch (error) {
      console.error('Erro ao enviar e-mail de reset:', error)
      const code = error?.code || ''
      let friendly = ''
      if (code === 'auth/user-not-found') friendly = 'E-mail não encontrado'
      else if (code === 'auth/invalid-email') friendly = 'E-mail inválido'
      else if (code === 'auth/too-many-requests') friendly = 'Muitas tentativas. Tente novamente mais tarde.'
      else if (code === 'auth/invalid-api-key') friendly = 'Chave de API inválida. Verifique a configuração.'
      else if (code === 'auth/operation-not-allowed') friendly = 'Operação não permitida. Verifique o Console Firebase.'
      else friendly = error?.message || 'tente novamente'
      setMessage('Erro ao enviar e-mail: ' + friendly)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    const emailTrimmed = email.trim()
    if (!emailTrimmed || !password) {
      setMessage('Informe e-mail e senha')
      return
    }
    setLoading(true)
    try {
      // Diagnóstico: verificar métodos de login disponíveis para o e-mail (sem bloquear)
      const methods = await fetchSignInMethodsForEmail(auth, emailTrimmed).catch((diagErr) => {
        console.debug('fetchSignInMethodsForEmail error:', diagErr?.code, diagErr?.message)
        return null
      })
      console.debug('Auth methods for email:', methods)

      await signInWithEmailAndPassword(auth, emailTrimmed, password)
      navigate('/painel', { replace: true })
    } catch (err) {
      console.error('Login error detailed:', err)
      const code = err?.code || ''
      let friendly = ''
      if (code === 'auth/user-not-found') friendly = 'Usuário não encontrado para este e-mail'
      else if (code === 'auth/wrong-password') friendly = 'Senha incorreta'
      else if (code === 'auth/invalid-credential') friendly = 'E-mail ou senha inválidos.'
      else if (code === 'auth/too-many-requests') friendly = 'Muitas tentativas. Tente novamente mais tarde.'
      else if (code === 'auth/network-request-failed') friendly = 'Falha de rede. Verifique sua conexão.'
      else if (code === 'auth/invalid-api-key') friendly = 'Chave de API inválida. Verifique a configuração.'
      else if (code === 'auth/operation-not-allowed') friendly = 'Login por senha não habilitado no Firebase.'
      else friendly = err?.message || 'verifique suas credenciais'
      setMessage('Falha no login: ' + friendly)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mx-auto max-w-md px-4 py-10">
      <h2 className="text-2xl font-semibold mb-6">Login</h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-mail" className="w-full border rounded p-2" />
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Senha" className="w-full border rounded p-2" />
        <button
          type="submit"
          className="w-full btn-login font-semibold px-4 py-2 rounded transition"
          disabled={loading}
        >
          {loading ? 'Entrando...' : 'Entrar'}
        </button>
        <button type="button" onClick={handleReset} className="w-full mt-2 border rounded px-4 py-2 hover:bg-gray-50 transition disabled:opacity-50 disabled:cursor-not-allowed" disabled={loading}>
          {loading ? 'Enviando...' : 'Esqueci minha senha'}
        </button>
      </form>

      <div className="mt-6 text-center">
        <p className="text-sm text-gray-600">
          Não tem uma conta?{' '}
          <button
            onClick={() => navigate('/criar-conta')}
            className="text-blue-600 hover:underline font-medium"
          >
            Cadastre-se
          </button>
        </p>
      </div>
      {message && <p className="mt-3 text-sm text-gray-600">{message}</p>}
    </section>
  )
}