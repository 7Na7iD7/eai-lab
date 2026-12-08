import { Component, type ReactNode } from 'react'

interface S {
  err: Error | null
}

export default class Boundary extends Component<{ children: ReactNode }, S> {
  state: S = { err: null }
  static getDerivedStateFromError(err: Error): S {
    return { err }
  }
  render() {
    if (!this.state.err) return this.props.children
    return (
      <div className="err-box">
        <h3>خطای غیرمنتظره</h3>
        <pre className="mono" style={{ whiteSpace: 'pre-wrap' }}>
          {String(this.state.err.message)}
        </pre>
        <button className="btn pri" onClick={() => location.reload()}>
          بارگذاری دوباره
        </button>
      </div>
    )
  }
}
