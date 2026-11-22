// Holds an error in the component studio's middle and right panes to the panes: the catalog stays, the page stays, and
// picking another component (resetKey) or "Try again" draws them anew. Without it, one component's code that throws as it
// is drawn would take the whole board's page down.
import { Component, type ReactNode } from 'react';
import { tr } from '../i18n/index.ts';

export class StudioBoundary extends Component<{ resetKey: string; children: ReactNode }, { error: Error | null; at: string }> {
  state = { error: null as Error | null, at: this.props.resetKey };
  static getDerivedStateFromError(error: Error) { return { error }; }
  static getDerivedStateFromProps(props: { resetKey: string }, state: { error: Error | null; at: string }) {
    return props.resetKey === state.at ? null : { error: null, at: props.resetKey };
  }
  componentDidCatch(error: Error) { console.error('[component studio]', error); }
  render() {
    if (!this.state.error) return this.props.children;
    return <main className="studio-stage"><div className="workspace-empty">
      <h2>{tr('The studio stopped drawing this one')}</h2>
      <p className="mono">{this.state.error.message}</p>
      <button type="button" className="btn" onClick={() => this.setState({ error: null })}>{tr('Try again')}</button>
    </div></main>;
  }
}
