/**
 * Suprime erros conhecidos e inofensivos causados por extensões do navegador
 * Referência: https://stackoverflow.com/questions/72494154/a-listener-indicated-an-asynchronous-response-by-returning-true
 */

export function suppressBrowserExtensionErrors() {
  // Capturar erros não tratados de promises
  window.addEventListener('unhandledrejection', (event) => {
    const error = event.reason
    
    // Erro causado por extensões do Chrome/Edge (safe to ignore)
    if (
      error?.message?.includes('A listener indicated an asynchronous response') ||
      error?.message?.includes('message channel closed before a response was received')
    ) {
      event.preventDefault()
      // Opcional: logar em ambiente dev para debug
      if (import.meta.env.MODE === 'development') {
        console.debug('[Extensão do navegador] Erro suprimido:', error.message)
      }
      return
    }

    // Erros offline do Firebase durante inicialização (safe to ignore temporariamente)
    if (
      error?.code === 'unavailable' ||
      error?.code === 'failed-precondition' ||
      error?.code === 'permission-denied' ||
      error?.message?.includes('client is offline') ||
      error?.message?.includes('Missing or insufficient permissions')
    ) {
      event.preventDefault()
      if (import.meta.env.MODE === 'development') {
        console.debug('[Firebase] Erro suprimido:', error.message)
      }
      return
    }
  })

  // Capturar erros globais do console
  const originalError = console.error
  console.error = (...args) => {
    const message = args[0]?.toString() || ''
    
    // Filtrar logs de extensão
    if (
      message.includes('A listener indicated an asynchronous response') ||
      message.includes('message channel closed')
    ) {
      if (import.meta.env.MODE === 'development') {
        console.debug('[Suprimido]', ...args)
      }
      return
    }

    // Chamar console.error original para outros erros
    originalError.apply(console, args)
  }
}
