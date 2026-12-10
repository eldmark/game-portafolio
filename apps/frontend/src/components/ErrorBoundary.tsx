import React, { Component, ErrorInfo, ReactNode } from 'react';
import { i18n } from '@/i18n';

interface Props {
  children?: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const isWebGL = this.state.error?.message.includes('WebGL') || 
                     this.state.error?.message.includes('context');

      return (
        <div className="loading-screen" style={{ textAlign: 'center', padding: '40px' }}>
          <div className="entry-copy" style={{ margin: '0 auto' }}>
            <h1>{i18n.t('error.title')}</h1>
            {isWebGL ? (
              <>
                <p>{i18n.t('error.webgl')}</p>
                <div className="entry-actions" style={{ justifyContent: 'center', marginTop: '20px' }}>
                  <button 
                    className="primary-button" 
                    onClick={() => window.location.reload()}
                    type="button"
                  >
                    {i18n.t('error.refresh')}
                  </button>
                  <a href="/#/recruiter" className="secondary-button">
                    {i18n.t('error.use2d')}
                  </a>
                </div>
              </>
            ) : (
              <>
                <p>{i18n.t('error.unexpected')}</p>
                <button 
                  className="primary-button" 
                  onClick={() => window.location.reload()}
                  style={{ marginTop: '20px' }}
                  type="button"
                >
                  {i18n.t('error.reload')}
                </button>
              </>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
