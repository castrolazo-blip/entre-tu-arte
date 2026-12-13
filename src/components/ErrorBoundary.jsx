import { Component } from 'react'

// Recarga pidiendo la página FRESCA: el teléfono puede tener guardada una copia vieja de la página
// (GitHub Pages deja guardarla unos minutos) que apunta a archivos de una versión que ya no existen;
// un reload() normal vuelve a usar esa copia. Cambiar un parámetro de la dirección obliga a pedirla de nuevo.
export function recargarFresca() {
  try {
    const u = new URL(window.location.href)
    u.searchParams.set('_r', Date.now().toString(36))
    window.location.replace(u.toString())
  } catch { window.location.reload() }
}

// Tras publicar una versión nueva, una pestaña abierta puede pedir archivos que ya no existen.
// Se recarga una sola vez para tomar la versión nueva en lugar de quedar en blanco.
export function recargarPorVersionNueva() {
  try {
    const clave = 'eta_recarga_version'
    if (sessionStorage.getItem(clave)) return false
    sessionStorage.setItem(clave, '1')
    recargarFresca()
    return true
  } catch { return false }
}

export default class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error) {
    if (/dynamically imported module|Importing a module script failed/i.test(String(error?.message))) recargarPorVersionNueva()
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-semibold">Algo salió mal</h1>
          <p className="mt-2 text-gris">Recarga la página para intentarlo de nuevo.</p>
          <button onClick={recargarFresca} className="btn-oscuro mt-6">Recargar</button>
        </div>
      </div>
    )
  }
}
