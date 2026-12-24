import {collection, doc, serverTimestamp, writeBatch} from 'firebase/firestore';
import {Minus, Plus, Trash2} from 'lucide-react';
import {useState} from 'react';
import {OperationType, db, handleFirestoreError} from '../lib/firebase';
import {
  formatRupiah,
  logErrorSafe,
  makeOrderCode,
  makeSafeId,
  saveVisitorOrderRef,
} from '../lib/helpers';
import {AppRoute, CartItem} from '../types';

interface CartPageProps {
  items: CartItem[];
  onUpdateQty: (productId: string, qty: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onNavigate: (route: AppRoute) => void;
  onNotify: (text: string, tone?: 'neutral' | 'error' | 'success') => void;
}

export function CartPage({
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onNavigate,
  onNotify,
}: CartPageProps) {
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const subtotalAll = items.reduce((sum, item) => sum + item.price * item.qty, 0);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (buyerName.trim().length < 2) {
      onNotify('Mohon isi nama penerima (minimal 2 karakter).', 'error');
      return;
    }
    if (buyerPhone.trim().length < 8) {
      onNotify('Mohon isi nomor WhatsApp aktif Anda.', 'error');
      return;
    }
    if (shippingAddress.trim().length < 8) {
      onNotify('Mohon isi alamat pengiriman lengkap.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const orderId = makeSafeId('ord');
      const orderCode = makeOrderCode();
      const summary = items
        .map((it) => `${it.qty}× ${it.name}`)
        .join(', ')
        .slice(0, 500);

      const batch = writeBatch(db);
      batch.set(doc(db, 'orders', orderId), {
        id: orderId,
        orderCode,
        buyerName: buyerName.trim().slice(0, 80),
        buyerPhone: buyerPhone.trim().slice(0, 25),
        shippingAddress: shippingAddress.trim().slice(0, 400),
        notes: notes.trim().slice(0, 400),
        itemsSummary: summary,
        subtotal: subtotalAll,
        totalAmount: subtotalAll,
        status: 'menunggu_bayar',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      for (const item of items) {
        const itemRef = doc(collection(db, 'orders', orderId, 'items'), makeSafeId('it'));
        batch.set(itemRef, {
          productId: item.productId,
          name: item.name.slice(0, 120),
          priceSnapshot: item.price,
          qty: item.qty,
          imageUrl: item.imageUrl.slice(0, 500),
        });
      }

      await batch.commit();
      saveVisitorOrderRef(orderId, orderCode);
      onClearCart();
      onNotify(`Pesanan ${orderCode} dibuat. Silakan pindai QRIS untuk membayar.`, 'success');
      onNavigate({page: 'track-order', orderId});
    } catch (error) {
      void logErrorSafe({
        source: 'checkout',
        code: 'visitor_order_create_failed',
        error,
        path: 'orders',
      });
      handleFirestoreError(error, OperationType.WRITE, 'orders');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <main className="max-w-[760px] mx-auto px-5 py-20 text-center">
        <h1 className="font-display text-4xl text-[#17141A] mb-3">Tas Belanja Kosong</h1>
        <p className="text-[16px] text-[#8E8A93] mb-8">
          Belum ada dasi di dalam tas Anda. Temukan koleksi dasi buatan tangan di katalog.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({page: 'catalog'})}
          className="px-7 py-3 bg-[#B3101F] text-white text-[15px] hover:bg-[#920C18] transition-colors cursor-pointer"
        >
          Jelajahi Katalog
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-[1160px] mx-auto px-5 md:px-8 py-12 md:py-16">
      <div className="mb-10 pb-5 border-b border-[#8E8A93]/25">
        <h1 className="font-display text-4xl text-[#17141A]">Tas Belanja & Pembayaran</h1>
        <p className="text-[15px] text-[#8E8A93] mt-1">
          Tidak perlu login. Isi data pengiriman lalu lanjutkan membayar melalui QRIS digital.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-5">
          {items.map((item) => (
            <div key={item.productId} className="flex gap-4 items-center pb-5 border-b border-[#8E8A93]/20">
              <img
                src={item.imageUrl}
                alt={item.name}
                referrerPolicy="no-referrer"
                className="w-20 h-24 object-cover bg-[#EEEDEF] border border-[#8E8A93]/25 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <h2 className="text-[17px] text-[#17141A] truncate">{item.name}</h2>
                <p className="text-sm text-[#3B1F3F] tabular-nums mt-0.5">{formatRupiah(item.price)}</p>
                <div className="flex items-center gap-3 mt-3">
                  <div className="inline-flex items-center border border-[#8E8A93]/35 bg-white">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.productId, Math.max(1, item.qty - 1))}
                      className="p-1.5 text-[#17141A] hover:bg-[#EEEDEF] cursor-pointer"
                      aria-label="Kurangi"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-sm tabular-nums">{item.qty}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.productId, Math.min(20, item.qty + 1))}
                      className="p-1.5 text-[#17141A] hover:bg-[#EEEDEF] cursor-pointer"
                      aria-label="Tambah"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.productId)}
                    className="p-1.5 text-[#8E8A93] hover:text-[#B3101F] cursor-pointer"
                    aria-label={`Hapus ${item.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="text-[15px] text-[#17141A] tabular-nums">
                  {formatRupiah(item.price * item.qty)}
                </p>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleCheckout}
          className="lg:col-span-5 bg-[#EEEDEF] border border-[#8E8A93]/25 p-6 md:p-8 space-y-4 lg:sticky lg:top-24"
        >
          <h2 className="font-display text-2xl text-[#17141A]">Data Pembeli</h2>

          <div className="py-3 border-y border-[#8E8A93]/30 flex justify-between text-[16px]">
            <span className="text-[#17141A]/80">Total Produk</span>
            <span className="tabular-nums font-medium text-[#3B1F3F]">{formatRupiah(subtotalAll)}</span>
          </div>

          <div>
            <label className="block text-sm text-[#17141A] mb-1">Nama Penerima</label>
            <input
              type="text"
              required
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              maxLength={80}
              placeholder="Contoh: Bima Wijaya"
              className="w-full px-3.5 py-2.5 bg-white border border-[#8E8A93]/40 text-[15px] focus:outline-none focus:border-[#3B1F3F]"
            />
          </div>

          <div>
            <label className="block text-sm text-[#17141A] mb-1">Nomor WhatsApp</label>
            <input
              type="tel"
              required
              value={buyerPhone}
              onChange={(e) => setBuyerPhone(e.target.value)}
              maxLength={25}
              placeholder="0812xxxxxxxx"
              className="w-full px-3.5 py-2.5 bg-white border border-[#8E8A93]/40 text-[15px] focus:outline-none focus:border-[#3B1F3F]"
            />
          </div>

          <div>
            <label className="block text-sm text-[#17141A] mb-1">Alamat Pengiriman Lengkap</label>
            <textarea
              required
              rows={3}
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              maxLength={400}
              placeholder="Jalan, nomor rumah, kecamatan, kota, kode pos"
              className="w-full px-3.5 py-2.5 bg-white border border-[#8E8A93]/40 text-[15px] focus:outline-none focus:border-[#3B1F3F]"
            />
          </div>

          <div>
            <label className="block text-sm text-[#17141A] mb-1">Catatan (Opsional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={400}
              placeholder="Misalnya: bungkus kado, jadwal kirim"
              className="w-full px-3.5 py-2.5 bg-white border border-[#8E8A93]/40 text-[15px] focus:outline-none focus:border-[#3B1F3F]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#B3101F] text-white text-[15px] font-medium hover:bg-[#920C18] transition-colors cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Membuat Pesanan...' : 'Buat Pesanan & Lanjut Bayar QRIS'}
          </button>

          <p className="text-xs text-[#8E8A93] leading-relaxed">
            Ongkos kirim tambahan (bila ada) dapat dikoordinasikan langsung dengan penjual melalui WhatsApp. Kode QRIS Admin langsung muncul setelah pesanan dibuat.
          </p>
        </form>
      </div>
    </main>
  );
}
