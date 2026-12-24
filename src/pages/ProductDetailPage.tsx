import {ArrowLeft, MessageCircle, Minus, Plus, ShoppingBag} from 'lucide-react';
import {useState} from 'react';
import {ArchFrame} from '../components/ArchFrame';
import {formatRupiah, resolveWhatsappUrl} from '../lib/helpers';
import {AppRoute, Product, StoreSettings} from '../types';

interface ProductDetailPageProps {
  product: Product | undefined;
  storeSettings: StoreSettings;
  onNavigate: (route: AppRoute) => void;
  onAddToCart: (product: Product, qty: number) => void;
}

export function ProductDetailPage({
  product,
  storeSettings,
  onNavigate,
  onAddToCart,
}: ProductDetailPageProps) {
  const [qty, setQty] = useState(1);

  if (!product) {
    return (
      <main className="max-w-[900px] mx-auto px-5 md:px-8 py-20 text-center">
        <h1 className="font-display text-3xl text-[#17141A] mb-3">Produk tidak ditemukan</h1>
        <p className="text-[15px] text-[#8E8A93] mb-6">
          Dasi yang Anda cari mungkin sudah tidak aktif atau dipindahkan oleh Admin.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({page: 'catalog'})}
          className="px-6 py-2.5 bg-[#B3101F] text-white text-sm hover:bg-[#920C18] cursor-pointer"
        >
          Kembali ke Katalog
        </button>
      </main>
    );
  }

  const maxQty = Math.max(1, product.stock);
  const waDisplay =
    product.whatsappLink?.trim() ||
    storeSettings.whatsappLink?.trim() ||
    product.whatsappNumber?.trim() ||
    storeSettings.whatsappNumber?.trim() ||
    '';
  const waUrl = resolveWhatsappUrl(
    product.whatsappLink || storeSettings.whatsappLink,
    product.whatsappNumber || storeSettings.whatsappNumber,
    `Halo Noiree, saya tertarik dengan dasi "${product.name}" (${formatRupiah(product.price)}). Apakah stok masih tersedia?`,
  );

  return (
    <main className="max-w-[1160px] mx-auto px-5 md:px-8 py-10 md:py-16">
      <button
        type="button"
        onClick={() => onNavigate({page: 'catalog'})}
        className="inline-flex items-center gap-2 text-sm text-[#8E8A93] hover:text-[#17141A] mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke Katalog</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-6 lg:sticky lg:top-24">
          <ArchFrame src={product.imageUrl} alt={product.name} />
        </div>

        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-6">
          <div className="pb-6 border-b border-[#8E8A93]/25">
            <p className="text-sm text-[#3B1F3F] mb-2">
              {product.category} <span aria-hidden="true">·</span> {storeSettings.storeName || 'Noiree'}
            </p>
            <h1 className="font-display text-4xl md:text-[42px] leading-tight text-[#17141A] mb-3">
              {product.name}
            </h1>
            <p className="text-2xl text-[#3B1F3F] tabular-nums">{formatRupiah(product.price)}</p>
          </div>

          <p className="text-[16px] text-[#17141A]/85 leading-relaxed">{product.description}</p>

          <dl className="grid grid-cols-2 gap-4 py-5 border-y border-[#8E8A93]/25 text-[15px]">
            <div>
              <dt className="text-xs text-[#8E8A93] mb-0.5">Bahan</dt>
              <dd className="text-[#17141A]">{product.material}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#8E8A93] mb-0.5">Warna</dt>
              <dd className="text-[#17141A]">{product.colorTone || 'Sesuai foto'}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#8E8A93] mb-0.5">Ketersediaan</dt>
              <dd className="text-[#17141A] tabular-nums">
                {product.stock > 0 ? `${product.stock} buah tersedia` : 'Stok habis'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#8E8A93] mb-0.5">Pembayaran</dt>
              <dd className="text-[#17141A]">QRIS Digital Admin</dd>
            </div>
          </dl>

          {/* Kontak WhatsApp Admin Langsung di Bagian Produk */}
          <div className="bg-[#EEEDEF]/70 border border-[#8E8A93]/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-[#8E8A93]">Link / Nomor WhatsApp Admin</p>
              <p className="text-[15px] font-medium text-[#17141A] break-all">
                {waDisplay || 'Belum dicantumkan Admin'}
              </p>
            </div>
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-[#3B1F3F] text-sm text-[#3B1F3F] hover:bg-[#3B1F3F] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Hubungi Admin</span>
              </a>
            )}
          </div>

          {/* Modul Pembelian */}
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <span className="text-sm text-[#8E8A93]">Jumlah</span>
              <div className="inline-flex items-center border border-[#8E8A93]/35 bg-white">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-[#17141A] hover:bg-[#EEEDEF] cursor-pointer"
                  aria-label="Kurangi jumlah"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-5 text-[15px] tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                  className="p-2.5 text-[#17141A] hover:bg-[#EEEDEF] cursor-pointer"
                  aria-label="Tambah jumlah"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => onAddToCart(product, qty)}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#B3101F] text-white text-[15px] font-medium hover:bg-[#920C18] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{product.stock > 0 ? 'Masukkan ke Tas Belanja' : 'Stok Habis'}</span>
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
