import { Component, type ReactNode } from 'react'

interface Props {
  onFail: () => void
  children: ReactNode
}

/** Any failure in the lazy 3D module (chunk load, WebGL context) leaves the SVG fallbacks in place. */
export default class ThreeBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onFail()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
