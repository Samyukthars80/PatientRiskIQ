import React from 'react';
import { AlertOctagon, RefreshCw, Home, Terminal } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null, showLogs: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    console.error("ErrorBoundary caught an exception:", error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/dashboard';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 text-white select-none font-sans">
          <div className="w-full max-w-xl bg-slate-800/80 border border-rose-500/35 rounded-3xl p-8 shadow-2xl backdrop-blur-xl space-y-6">
            
            {/* Header */}
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-full bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-500 animate-pulse">
                <AlertOctagon size={28} />
              </div>
              <div>
                <h2 className="text-xl font-black text-rose-400">Something went wrong</h2>
                <p className="text-xs text-slate-400 font-semibold mt-1">An unexpected error occurred during interface rendering.</p>
              </div>
            </div>

            {/* Error Message */}
            <div className="bg-slate-950/50 border border-rose-500/10 rounded-2xl p-4 text-xs font-semibold text-rose-300 leading-relaxed font-mono">
              {this.state.error && this.state.error.toString()}
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={this.handleReload}
                className="flex-1 flex items-center justify-center gap-1.5 py-3 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-2xl transition shadow-md shadow-rose-600/10"
              >
                <RefreshCw size={14} /> Reload Interface
              </button>
              <button
                onClick={this.handleGoHome}
                className="flex-1 flex items-center justify-center gap-1.5 py-3 border border-slate-700 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-2xl transition"
              >
                <Home size={14} /> Return to Dashboard
              </button>
              <button
                onClick={() => this.setState({ showLogs: !this.state.showLogs })}
                className="flex items-center justify-center gap-1.5 px-4 py-3 border border-slate-700 hover:bg-slate-700 text-slate-400 hover:text-slate-300 text-xs font-bold rounded-2xl transition"
              >
                <Terminal size={14} /> {this.state.showLogs ? "Hide Logs" : "View Logs"}
              </button>
            </div>

            {/* Diagnostics Logs Drawer */}
            {this.state.showLogs && this.state.errorInfo && (
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-[10px] font-mono text-slate-400 max-h-56 overflow-y-auto whitespace-pre-wrap leading-normal scrollbar-thin">
                {this.state.errorInfo.componentStack}
              </div>
            )}

          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
