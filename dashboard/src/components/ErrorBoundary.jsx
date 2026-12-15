import { Component } from 'react'
import ErrorPage from './ErrorPage'

// Menangkap galat saat render di mana pun lalu menampilkan halaman 500.
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error, info) {
    console.error('Galat aplikasi:', error, info.componentStack)
  }

  render() {
    return this.state.failed ? <ErrorPage code={500} /> : this.props.children
  }
}
