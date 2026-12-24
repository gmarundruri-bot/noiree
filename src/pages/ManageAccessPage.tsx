import {Lock, LogOut, ShieldCheck} from 'lucide-react';
import {useState} from 'react';
import {useAuth} from '../context/AuthContext';
import {ADMIN_OWNER_EMAIL} from '../types';
import {AppRoute} from '../types';

interface ManageAccessPageProps {
  onNavigate: (route: AppRoute) => void;
  onNotify: (text: string, tone?: 'neutral' | 'error' | 'success') => void;
}

export function ManageAccessPage({onNavigate, onNotify}: ManageAccessPageProps) {
  const {
    authReady,
    firebaseUser,
    isAdmin,
    adminLockExists,
    canClaimFirstAdmin,
    signInAdminWithGoogle,
    signOutAdmin,
    claimSingleAdminLock,
  } = useAuth();
  const [busy, setBusy] = useState(false);

  const handleGoogleSignIn = async () => {
    setBusy(true);
    try {
      await signInAdminWithGoogle();
      onNotify('Berhasil masuk dengan akun Google.', 'success');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal masuk dengan Google. Coba lagi.',
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleClaimAdmin = async () => {
    setBusy(true);
    try {
      await claimSingleAdminLock();
      onNotify('Akun Anda telah aktif dan dikunci sebagai Admin tunggal Noiree.', 'success');
      onNavigate({page: 'admin'});
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal mengaktifkan Admin tunggal.',
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOutAdmin();
      onNotify('Berhasil keluar dari sesi Admin.', 'neutral');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="max-w-[560px] mx-auto px-5 md:px-8 py-14 md:py-20">
      <div className="mb-8 pb-5 border-b border-[#8E8A93]/25">
        <p className="text-sm text-[#3B1F3F] mb-1">Khusus Pemilik Toko</p>
        <h1 className="font-display text-4xl text-[#17141A]">Masuk Admin</h1>
        <p className="text-[15px] text-[#8E8A93] mt-2 leading-relaxed">
          Toko ini hanya dikelola oleh satu Admin tunggal untuk menambahkan produk, mengatur kode QRIS, memasang link WhatsApp, dan memantau pesanan. Pengunjung tidak perlu login untuk berbelanja.
        </p>
      </div>

      {!authReady ? (
        <div className="h-40 bg-[#EEEDEF] animate-pulse" />
      ) : isAdmin ? (
        <div className="bg-white border border-[#8E8A93]/30 p-7 space-y-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-[#3B1F3F] shrink-0 mt-0.5" />
            <div>
              <p className="text-[17px] font-medium text-[#17141A]">Admin Tunggal Aktif</p>
              <p className="text-sm text-[#8E8A93] mt-0.5">{firebaseUser?.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate({page: 'admin'})}
              className="px-6 py-2.5 bg-[#B3101F] text-white text-sm font-medium hover:bg-[#920C18] transition-colors cursor-pointer"
            >
              Buka Panel Admin
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#8E8A93]/40 text-sm text-[#17141A] hover:border-[#17141A] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      ) : !firebaseUser ? (
        <div className="bg-white border border-[#8E8A93]/30 p-7 space-y-5">
          <p className="text-[15px] text-[#17141A]/85 leading-relaxed">
            Masuk menggunakan akun Google pemilik (<span className="font-medium text-[#3B1F3F]">{ADMIN_OWNER_EMAIL}</span>) untuk membuka Panel Admin.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogleSignIn()}
            className="w-full py-3 bg-[#3B1F3F] text-white text-[15px] font-medium hover:bg-[#2a152e] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {busy ? 'Memproses...' : 'Masuk dengan Google'}
          </button>
        </div>
      ) : canClaimFirstAdmin ? (
        <div className="bg-white border border-[#3B1F3F]/40 p-7 space-y-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-[#3B1F3F] shrink-0 mt-0.5" />
            <div>
              <p className="text-[17px] font-medium text-[#17141A]">Aktivasi Pertama Kali</p>
              <p className="text-sm text-[#8E8A93] mt-1 leading-relaxed">
                Anda masuk sebagai <span className="text-[#17141A] font-medium">{firebaseUser.email}</span>. Klik tombol di bawah untuk mengunci akun ini sebagai satu-satunya Admin Noiree secara permanen.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleClaimAdmin()}
              className="px-6 py-2.5 bg-[#B3101F] text-white text-sm font-medium hover:bg-[#920C18] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'Mengaktifkan...' : 'Aktifkan & Kunci Admin Tunggal'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSignOut()}
              className="px-5 py-2.5 border border-[#8E8A93]/40 text-sm text-[#17141A] cursor-pointer"
            >
              Keluar
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#8E8A93]/30 p-7 space-y-4">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#8E8A93] shrink-0 mt-0.5" />
            <div>
              <p className="text-[16px] font-medium text-[#17141A]">Akses Dibatasi</p>
              <p className="text-sm text-[#8E8A93] mt-1 leading-relaxed">
                {adminLockExists
                  ? `Akun ${firebaseUser.email || 'ini'} bukan Admin toko. Akses Admin Noiree sudah terkunci untuk tepat satu akun pemilik.`
                  : `Akun ${firebaseUser.email || 'ini'} tidak cocok dengan akun pemilik terdaftar.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#3B1F3F] text-sm text-[#3B1F3F] hover:bg-[#3B1F3F] hover:text-white transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Ganti Akun Google</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate({page: 'home'})}
              className="px-5 py-2.5 text-sm text-[#8E8A93] hover:text-[#17141A] cursor-pointer"
            >
              Kembali ke Beranda
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
