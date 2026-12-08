import { Component } from 'react'
import { AlertTriangle } from 'lucide-react'
import { tx } from '../../i18n'

export default class WidgetErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error(`Erro na ferramenta "${this.props.label || 'descoñecida'}":`, error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
          <AlertTriangle size={22} className="text-xogun-red" />
          <p className="text-xogun-text text-sm">{tx("Esta ferramenta atopou un erro.")}</p>
          <p className="text-xogun-muted text-xs">
            {this.props.label && <>({this.props.label}) </>}
            {tx("Proba a pechala e abrila de novo.")}
          </p>
        </div>
      )
    }
    return this.props.children
  }
}
