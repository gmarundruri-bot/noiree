import {Menu, ShoppingBag, X} from 'lucide-react';
import {useState} from 'react';
import {useAuth} from '../context/AuthContext';
import {AppRoute} from '../types';

interface HeaderProps {
  route: AppRoute;
  cartCount: number;
  onNavigate: (route: AppRoute) => void;
}

export function Header({route, cartCount, onNavigate}: HeaderProps) {
  const {isAdmin} = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: {label: string; target: AppRoute; active: boolean}[] = [
    {label: 'Beranda', target: {page: 'home'}, active: route.page === 'home'},
    {
      label: 'Katalog',
      target: {page: 'catalog'},
      active: route.page === 'catalog' || route.page === 'product',
    },
    {
      label: 'Lacak Pesanan',
      target: {page: 'track-order'},
      active: route.page === 'track-order',
    },
  ];

  // Menu Panel hanya tampil bagi Admin tunggal yang sudah masuk
  if (isAdmin) {
    navItems.push({
      label: 'Panel Admin',
      target: {page: 'admin'},
      active: route.page === 'admin',
    });
  }

  const go = (target: AppRoute) => {
    setMobileOpen(false);
    onNavigate(target);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#8E8A93]/25">
      <div className="max-w-[1200px] mx-auto px-5 md:px-8 h-16 md:h-[72px] flex items-center justify-between gap-8">
        {/* Zona 1: Wordmark satu baris */}
        <button
          type="button"
          onClick={() => go({page: 'home'})}
          className="font-display text-3xl md:text-[32px] leading-none text-[#17141A] tracking-tight whitespace-nowrap shrink-0 cursor-pointer hover:text-[#3B1F3F] transition-colors"
        >
          Noiree
        </button>

        {/* Zona 2: Tautan navigasi bersih tanpa menu login pengunjung */}
        <nav className="hidden md:flex items-center gap-7 text-[15px] text-[#17141A]" aria-label="Navigasi utama">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => go(item.target)}
              className={`whitespace-nowrap shrink-0 py-1 cursor-pointer transition-colors border-b ${
                item.active
                  ? 'border-[#3B1F3F] text-[#3B1F3F] font-medium'
                  : 'border-transparent hover:border-[#8E8A93]/60 text-[#17141A]/85 hover:text-[#17141A]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zona 3: Tas Belanja */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => go({page: 'cart'})}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#B3101F] text-white text-sm font-medium hover:bg-[#920C18] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={`Buka tas belanja, ${cartCount} barang`}
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
            <span>Tas</span>
            <span className="tabular-nums">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 text-[#17141A] hover:text-[#3B1F3F] cursor-pointer"
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#8E8A93]/20 bg-white px-5 py-4 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => go(item.target)}
              className={`block w-full text-left py-2.5 text-base border-b border-[#8E8A93]/15 last:border-none cursor-pointer ${
                item.active ? 'text-[#3B1F3F] font-medium' : 'text-[#17141A]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
