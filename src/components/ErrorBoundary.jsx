import React from 'react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { temErro: false, mensagem: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      temErro: true,
      mensagem: error?.message ? String(error.message).slice(0, 240) : 'Erro inesperado na interface.'
    };
  }

  componentDidCatch(error, info) {
    if (typeof this.props.onError === 'function') {
      this.props.onError(error, info);
    }
  }

  recarregar = () => {
    this.setState({ temErro: false, mensagem: '' });
    if (typeof this.props.onReset === 'function') {
      this.props.onReset();
    }
  };

  render() {
    if (!this.state.temErro) {
      return this.props.children;
    }

    return (
      <main
        role="alert"
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: 24,
          background: '#0a0a0a',
          color: '#f5f5f5',
          fontFamily: 'system-ui, -apple-system, sans-serif'
        }}
      >
        <section
          style={{
            maxWidth: 460,
            width: '100%',
            padding: 24,
            borderRadius: 12,
            background: '#141414',
            border: '1px solid #2b2b2b'
          }}
        >
          <h1 style={{ fontSize: 18, margin: '0 0 10px' }}>Ocorreu uma falha inesperada</h1>
          <p style={{ fontSize: 14, color: '#bbb', margin: '0 0 16px' }}>
            {this.state.mensagem}
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={this.recarregar}
              style={{
                padding: '8px 14px',
                borderRadius: 8,
                border: '1px solid #3f3f46',
                background: '#27272a',
                color: '#fff',
                cursor: 'pointer'
              }}
            >
              Tentar novamente
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '8px 14px',
                borderRadius: 8,
                border: '1px solid #3f3f46',
                background: 'transparent',
                color: '#e4e4e7',
                cursor: 'pointer'
              }}
            >
              Recarregar página
            </button>
          </div>
        </section>
      </main>
    );
  }
}

export default ErrorBoundary;
