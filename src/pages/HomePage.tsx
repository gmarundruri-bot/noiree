import {ArrowRight, MessageCircle, QrCode} from 'lucide-react';
import {ArchFrame} from '../components/ArchFrame';
import {formatRupiah, resolveWhatsappUrl} from '../lib/helpers';
import {AppRoute, Product, StoreSettings} from '../types';

interface HomePageProps {
  products: Product[];
  storeSettings: StoreSettings;
  loading: boolean;
  onNavigate: (route: AppRoute) => void;
  onAddToCart: (product: Product) => void;
}

export function HomePage({
  products,
  storeSettings,
  loading,
  onNavigate,
  onAddToCart,
}: HomePageProps) {
  const featured = products.slice(0, 4);
  const waDisplay = storeSettings.whatsappLink?.trim() || storeSettings.whatsappNumber?.trim() || '';
  const waUrl = resolveWhatsappUrl(
    storeSettings.whatsappLink,
    storeSettings.whatsappNumber,
    `Halo ${storeSettings.storeName || 'Noiree'}, saya ingin bertanya mengenai dasi di katalog Noiree.`,
  );

  return (
    <main>
      {/* Hero Editorial Terang */}
      <section className="bg-[#EEEDEF] border-b border-[#8E8A93]/20">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8 py-14 md:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center">
              <p className="text-sm text-[#3B1F3F] tracking-wide mb-4">Koleksi Dasi Buatan Tangan</p>
              <h1 className="font-display text-[clamp(2.5rem,4.5vw,3.9rem)] leading-[1.08] text-[#17141A] mb-6">
                Keanggunan Gelap yang Tenang di Setiap Simpul
              </h1>
              <p className="text-[17px] text-[#17141A]/80 leading-relaxed mb-8 max-w-md">
                Belanja langsung tanpa perlu mendaftar. Pilih dasi sutra dan beludru plum buatan tangan, hubungi WhatsApp Admin, lalu bayar praktis lewat QRIS digital.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate({page: 'catalog'})}
                  className="inline-flex items-center gap-2 px-7 py-3 bg-[#B3101F] text-white text-[15px] font-medium hover:bg-[#920C18] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Jelajahi Koleksi</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                {waUrl ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 border border-[#3B1F3F] text-[#3B1F3F] text-[15px] hover:bg-[#3B1F3F] hover:text-white transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp Admin</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate({page: 'track-order'})}
                    className="px-6 py-3 border border-[#3B1F3F] text-[#3B1F3F] text-[15px] hover:bg-[#3B1F3F] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Lacak Pesanan
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 flex">
              <div className="w-full overflow-hidden bg-white border border-[#8E8A93]/25">
                <img
                  src="/src/assets/images/hero_noiree_editorial_1797937962006.jpg"
                  alt="Dua dasi sutra jacquard hitam dan beludru plum buatan tangan Noiree di atas batu travertine"
                  referrerPolicy="no-referrer"
                  className="w-full h-full min-h-[300px] max-h-[520px] object-cover object-center"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Koleksi Pilihan (Bingkai Lengkung Runcing Gotik) */}
      <section className="max-w-[1200px] mx-auto px-5 md:px-8 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12 pb-4 border-b border-[#8E8A93]/25">
          <div>
            <p className="text-sm text-[#8E8A93] mb-1">Pilihan Atelier</p>
            <h2 className="font-display text-3xl md:text-4xl text-[#17141A]">Koleksi Terbaru</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({page: 'catalog'})}
            className="text-[15px] text-[#3B1F3F] hover:text-[#B3101F] transition-colors inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <span>Lihat semua katalog</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="animate-pulse">
                <div className="aspect-[3/4] bg-[#EEEDEF] rounded-t-full mb-4" />
                <div className="h-4 w-2/3 bg-[#EEEDEF] mb-2" />
                <div className="h-4 w-1/3 bg-[#EEEDEF]" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {featured.map((product) => (
              <article key={product.id} className="group flex flex-col">
                <button
                  type="button"
                  onClick={() => onNavigate({page: 'product', productId: product.id})}
                  className="text-left cursor-pointer block transition-transform duration-200 group-hover:-translate-y-0.5"
                >
                  <ArchFrame src={product.imageUrl} alt={product.name} className="mb-4" />
                  <p className="text-xs text-[#8E8A93] mb-1">
                    {product.category} <span aria-hidden="true">·</span>{' '}
                    {product.stock > 0 ? `Stok ${product.stock}` : 'Habis'}
                  </p>
                  <h3 className="text-[18px] font-medium text-[#17141A] leading-snug mb-1 group-hover:text-[#3B1F3F] transition-colors">
                    {product.name}
                  </h3>
                  <p className="text-[15px] text-[#3B1F3F] tabular-nums">{formatRupiah(product.price)}</p>
                </button>

                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => onAddToCart(product)}
                  className="mt-4 w-full py-2 border border-[#17141A]/25 text-sm text-[#17141A] hover:border-[#B3101F] hover:bg-[#B3101F] hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  {product.stock > 0 ? 'Tambah ke Tas' : 'Stok Habis'}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Tempat Khusus Pembayaran QRIS & Link WhatsApp Admin */}
      <section id="qris-whatsapp" className="bg-[#EEEDEF] border-y border-[#8E8A93]/25">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8 py-16 md:py-20">
          <div className="mb-10 pb-4 border-b border-[#8E8A93]/25 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-sm text-[#3B1F3F] mb-1">Pembayaran & Kontak Langsung</p>
              <h2 className="font-display text-3xl md:text-4xl text-[#17141A]">
                Pembayaran QRIS & Link WhatsApp
              </h2>
            </div>
            <p className="text-sm text-[#8E8A93]">Diatur langsung oleh Admin {storeSettings.storeName || 'Noiree'}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
            {/* Kotak 1: QRIS Pembayaran */}
            <div className="bg-white border border-[#8E8A93]/30 p-7 md:p-8 flex flex-col">
              <div className="flex items-center gap-2.5 text-[#3B1F3F] mb-4">
                <QrCode className="w-5 h-5" strokeWidth={1.75} />
                <h3 className="font-display text-2xl text-[#17141A]">Kode QRIS Pembayaran</h3>
              </div>

              <div className="flex-1 flex flex-col sm:flex-row gap-6 items-start">
                <div className="w-48 h-48 shrink-0 bg-[#EEEDEF]/60 border border-[#8E8A93]/30 flex items-center justify-center p-2">
                  {storeSettings.qrisImageUrl ? (
                    <img
                      src={storeSettings.qrisImageUrl}
                      alt={`Kode QRIS ${storeSettings.qrisMerchantName || storeSettings.storeName || 'Noiree'}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain bg-white"
                    />
                  ) : (
                    <div className="text-center px-4">
                      <QrCode className="w-10 h-10 text-[#8E8A93]/70 mx-auto mb-2" strokeWidth={1.4} />
                      <p className="text-xs text-[#8E8A93] leading-relaxed">
                        Gambar QRIS akan tampil di sini setelah diunggah Admin.
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-3 text-[15px] text-[#17141A]/85 leading-relaxed">
                  {storeSettings.qrisMerchantName && (
                    <p className="font-medium text-[#17141A]">
                      Nama Merchant: {storeSettings.qrisMerchantName}
                    </p>
                  )}
                  <p>
                    {storeSettings.paymentNote ||
                      'Pindai kode QRIS di samping sesuai total belanja Anda, lalu unggah bukti bayar pada halaman Lacak Pesanan.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate({page: 'track-order'})}
                    className="inline-flex items-center gap-1.5 text-sm text-[#B3101F] hover:text-[#920C18] cursor-pointer pt-1"
                  >
                    <span>Unggah bukti bayar pesanan</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Kotak 2: Link WhatsApp Admin */}
            <div className="bg-white border border-[#8E8A93]/30 p-7 md:p-8 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center gap-2.5 text-[#3B1F3F] mb-4">
                  <MessageCircle className="w-5 h-5" strokeWidth={1.75} />
                  <h3 className="font-display text-2xl text-[#17141A]">Link WhatsApp Admin</h3>
                </div>
                <p className="text-[15px] text-[#17141A]/80 leading-relaxed mb-5">
                  Tanyakan ketersediaan stok, detail ukuran, ongkos kirim, atau kirim konfirmasi pembayaran langsung ke WhatsApp Admin.
                </p>

                <div className="bg-[#EEEDEF]/60 border border-[#8E8A93]/25 p-4">
                  <p className="text-xs text-[#8E8A93] mb-1">Tautan / Nomor Aktif</p>
                  {waDisplay ? (
                    <p className="text-[15px] font-medium text-[#17141A] break-all">{waDisplay}</p>
                  ) : (
                    <p className="text-sm text-[#8E8A93]">
                      Link WhatsApp belum dipasang oleh Admin.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {waUrl ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#3B1F3F] text-white text-[15px] font-medium hover:bg-[#2a152e] transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Hubungi via WhatsApp</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#8E8A93]/25 text-[#8E8A93] text-[15px] cursor-not-allowed whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Menunggu Link WhatsApp Admin</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Kisah Kerajinan Atelier */}
      <section className="max-w-[1200px] mx-auto px-5 md:px-8 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 overflow-hidden border border-[#8E8A93]/25 bg-white">
            <img
              src="/src/assets/images/atelier_craftsmanship_1797937966040.jpg"
              alt="Meja kerja penjahit Noiree dengan potongan sutra hitam, plum gelap, dan merah"
              referrerPolicy="no-referrer"
              className="w-full aspect-[16/9] object-cover"
            />
          </div>

          <div className="lg:col-span-5">
            <p className="text-sm text-[#3B1F3F] mb-2">Dikerjakan Satu per Satu</p>
            <h2 className="font-display text-3xl md:text-4xl text-[#17141A] mb-5">
              Potongan Tangan, Bukan Produksi Massal
            </h2>
            <p className="text-[16px] text-[#17141A]/80 leading-relaxed mb-5">
              Setiap dasi Noiree dipotong serong 45 derajat agar tidak mudah melintir saat diikat. Ujung bilah diselesaikan dengan jahitan tangan halus dan lapisan dalam pilihan berwarna plum maupun merah gelap.
            </p>
            <div className="pt-4 border-t border-[#8E8A93]/30 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#3B1F3F]">
              <span>Potongan Bias 45°</span>
              <span aria-hidden="true">·</span>
              <span>Pelapis Wol Ringan</span>
              <span aria-hidden="true">·</span>
              <span>Bayar QRIS Digital</span>
            </div>
          </div>
        </div>
      </section>

      {/* Cara Memesan Tanpa Login */}
      <section className="max-w-[1200px] mx-auto px-5 md:px-8 pt-4 pb-4">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="font-display text-3xl md:text-4xl text-[#17141A] mb-3">
            Belanja Mudah Tanpa Akun
          </h2>
          <p className="text-[16px] text-[#8E8A93]">
            Tidak perlu login atau mendaftar — cukup pilih dasi, hubungi WhatsApp Admin bila perlu, dan bayar melalui QRIS.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-[#8E8A93]/25 pt-10">
          <div>
            <p className="font-display text-2xl text-[#3B1F3F] mb-2">01. Pilih & Masukkan Tas</p>
            <p className="text-[15px] text-[#17141A]/80 leading-relaxed">
              Jelajahi koleksi, klik link WhatsApp Admin bila ingin bertanya, dan masukkan pilihan Anda ke tas belanja.
            </p>
          </div>
          <div>
            <p className="font-display text-2xl text-[#3B1F3F] mb-2">02. Isi Alamat Pengiriman</p>
            <p className="text-[15px] text-[#17141A]/80 leading-relaxed">
              Masukkan nama, nomor WhatsApp, serta alamat kirim lengkap untuk mendapatkan kode pesanan unik.
            </p>
          </div>
          <div>
            <p className="font-display text-2xl text-[#3B1F3F] mb-2">03. Pindai QRIS Digital</p>
            <p className="text-[15px] text-[#17141A]/80 leading-relaxed">
              Pindai kode QRIS Admin yang tampil di website, unggah bukti bayar, dan pantau status lewat kode pesanan.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
