import {useAuth} from '../context/AuthContext';
import {resolveWhatsappUrl} from '../lib/helpers';
import {AppRoute, StoreSettings} from '../types';

interface FooterProps {
  storeSettings: StoreSettings;
  onNavigate: (route: AppRoute) => void;
}

export function Footer({storeSettings, onNavigate}: FooterProps) {
  const {isAdmin} = useAuth();
  const waDisplay = storeSettings.whatsappLink?.trim() || storeSettings.whatsappNumber?.trim() || '';
  const waUrl = resolveWhatsappUrl(
    storeSettings.whatsappLink,
    storeSettings.whatsappNumber,
    `Halo ${storeSettings.storeName || 'Noiree'}, saya ingin bertanya mengenai koleksi dasi.`,
  );

  return (
    <footer className="bg-[#EEEDEF] border-t border-[#8E8A93]/25 mt-20">
      <div className="max-w-[1200px] mx-auto px-5 md:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <p className="font-display text-3xl text-[#17141A] mb-3">{storeSettings.storeName || 'Noiree'}</p>
            <p className="text-[15px] text-[#17141A]/75 leading-relaxed max-w-xs">
              Dasi buatan tangan bergaya gotik elegan. Belanja langsung tanpa perlu membuat akun, bayar praktis dengan QRIS.
            </p>
            {waDisplay && (
              <p className="text-sm text-[#3B1F3F] mt-3 break-all">
                WhatsApp: {waDisplay}
              </p>
            )}
          </div>

          <div>
            <p className="text-xs tracking-wider text-[#8E8A93] mb-3">Belanja</p>
            <div className="flex flex-col items-start gap-2 text-[15px] text-[#17141A]">
              <button type="button" onClick={() => onNavigate({page: 'catalog'})} className="hover:text-[#3B1F3F] cursor-pointer">
                Katalog Dasi
              </button>
              <button type="button" onClick={() => onNavigate({page: 'cart'})} className="hover:text-[#3B1F3F] cursor-pointer">
                Tas Belanja
              </button>
              <button type="button" onClick={() => onNavigate({page: 'track-order'})} className="hover:text-[#3B1F3F] cursor-pointer">
                Lacak & Bayar Pesanan
              </button>
              {waUrl && (
                <a href={waUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#3B1F3F]">
                  Hubungi via WhatsApp
                </a>
              )}
            </div>
          </div>

          <div>
            <p className="text-xs tracking-wider text-[#8E8A93] mb-3">Informasi & Admin</p>
            <div className="flex flex-col items-start gap-2 text-[15px] text-[#17141A]">
              <button type="button" onClick={() => onNavigate({page: 'privacy'})} className="hover:text-[#3B1F3F] cursor-pointer">
                Kebijakan Privasi
              </button>
              <button type="button" onClick={() => onNavigate({page: 'terms'})} className="hover:text-[#3B1F3F] cursor-pointer">
                Syarat & Ketentuan
              </button>
              <button
                type="button"
                onClick={() => onNavigate({page: isAdmin ? 'admin' : 'manage-access'})}
                className="text-[#3B1F3F] hover:text-[#B3101F] cursor-pointer"
              >
                {isAdmin ? 'Buka Panel Admin' : 'Masuk Admin'}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#8E8A93]/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-[#8E8A93]">
          <p>© {new Date().getFullYear()} {storeSettings.storeName || 'Noiree'}. Seluruh hak cipta dilindungi.</p>
          <p>Belanja Tanpa Akun · Pembayaran QRIS Digital</p>
        </div>
      </div>
    </footer>
  );
}
