import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{children: React.ReactNode}, State> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false, message: ''};
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan tampilan yang tidak terduga.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#EEEDEF] flex items-center justify-center px-6 py-16">
          <div className="max-w-md w-full bg-white p-10 text-center border border-[#8E8A93]/30">
            <h1 className="font-display text-3xl text-[#17141A] mb-3">Noiree</h1>
            <p className="text-base text-[#17141A] mb-2">Halaman mengalami kendala saat dimuat.</p>
            <p className="text-sm text-[#8E8A93] mb-6 leading-relaxed">
              Silakan muat ulang halaman. Jika kendala berlanjut, periksa koneksi atau hak akses akun Anda.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#B3101F] text-white text-sm font-medium hover:bg-[#920C18] transition-colors cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
