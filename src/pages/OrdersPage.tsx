import {collection, doc, getDoc, getDocs, serverTimestamp, updateDoc} from 'firebase/firestore';
import {MessageCircle, Search, Upload} from 'lucide-react';
import {useEffect, useState} from 'react';
import {db} from '../lib/firebase';
import {
  formatDateTime,
  formatRupiah,
  getSavedVisitorOrders,
  logErrorSafe,
  resolveWhatsappUrl,
  saveVisitorOrderRef,
  uploadVisitorPaymentProof,
} from '../lib/helpers';
import {
  AppRoute,
  ORDER_STATUS_COLOR,
  ORDER_STATUS_LABELS,
  Order,
  OrderItem,
  StoreSettings,
} from '../types';

interface OrdersPageProps {
  initialOrderId?: string;
  storeSettings: StoreSettings;
  onNavigate: (route: AppRoute) => void;
  onNotify: (text: string, tone?: 'neutral' | 'error' | 'success') => void;
}

export function OrdersPage({initialOrderId, storeSettings, onNavigate, onNotify}: OrdersPageProps) {
  const [savedRefs, setSavedRefs] = useState(getSavedVisitorOrders());
  const [lookupId, setLookupId] = useState(initialOrderId || '');
  const [orders, setOrders] = useState<Order[]>([]);
  const [itemsMap, setItemsMap] = useState<Record<string, OrderItem[]>>({});
  const [loading, setLoading] = useState(true);
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const loadByIds = async (ids: string[]) => {
    setLoading(true);
    try {
      const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
      const found: Order[] = [];
      const itemAcc: Record<string, OrderItem[]> = {};

      for (const id of uniqueIds) {
        try {
          const snap = await getDoc(doc(db, 'orders', id));
          if (snap.exists()) {
            const ord = snap.data() as Order;
            found.push(ord);
            const itemsSnap = await getDocs(collection(db, 'orders', id, 'items'));
            itemAcc[id] = itemsSnap.docs.map((d) => d.data() as OrderItem);
          }
        } catch {
          // Lewati ID tidak valid atau tidak ditemukan
        }
      }

      found.sort(
        (a, b) =>
          ((b.createdAt as {seconds?: number})?.seconds || 0) -
          ((a.createdAt as {seconds?: number})?.seconds || 0),
      );
      setOrders(found);
      setItemsMap(itemAcc);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const ids = savedRefs.map((r) => r.id);
    if (initialOrderId && !ids.includes(initialOrderId)) {
      ids.unshift(initialOrderId);
    }
    void loadByIds(ids);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOrderId]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = lookupId.trim();
    if (!clean) return;
    try {
      const snap = await getDoc(doc(db, 'orders', clean));
      if (!snap.exists()) {
        onNotify('Pesanan dengan ID tersebut tidak ditemukan.', 'error');
        return;
      }
      const ord = snap.data() as Order;
      saveVisitorOrderRef(ord.id, ord.orderCode);
      const nextRefs = getSavedVisitorOrders();
      setSavedRefs(nextRefs);
      await loadByIds([ord.id, ...nextRefs.map((r) => r.id)]);
      onNotify(`Pesanan ${ord.orderCode} ditemukan.`, 'success');
    } catch {
      onNotify('Format ID pesanan tidak valid.', 'error');
    }
  };

  const handleUploadProof = async (order: Order, file: File | undefined) => {
    if (!file) return;
    setUploadingId(order.id);
    try {
      const url = await uploadVisitorPaymentProof(file);
      await updateDoc(doc(db, 'orders', order.id), {
        paymentProofUrl: url,
        status: 'menunggu_verifikasi',
        updatedAt: serverTimestamp(),
      });
      onNotify('Bukti pembayaran berhasil diunggah. Admin akan segera memverifikasi.', 'success');
      const ids = savedRefs.map((r) => r.id);
      if (initialOrderId && !ids.includes(initialOrderId)) ids.unshift(initialOrderId);
      await loadByIds(ids);
    } catch (err) {
      void logErrorSafe({
        source: 'payment_proof_upload',
        code: 'upload_failed',
        error: err,
        path: `orders/${order.id}`,
      });
      onNotify(err instanceof Error ? err.message : 'Gagal mengunggah bukti bayar.', 'error');
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <main className="max-w-[1000px] mx-auto px-5 md:px-8 py-12 md:py-16">
      <div className="mb-8 pb-5 border-b border-[#8E8A93]/25">
        <h1 className="font-display text-4xl text-[#17141A]">Lacak & Bayar Pesanan</h1>
        <p className="text-[15px] text-[#8E8A93] mt-1">
          Pesanan yang dibuat di perangkat ini tampil otomatis di bawah. Pindai QRIS Admin lalu unggah bukti bayar Anda.
        </p>
      </div>

      {/* Pencarian berdasarkan ID Pesanan */}
      <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3 mb-10 max-w-lg">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8E8A93] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={lookupId}
            onChange={(e) => setLookupId(e.target.value)}
            placeholder="Tempel ID pesanan (misal: ord-...)"
            className="w-full pl-10 pr-4 py-2.5 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-[15px] focus:outline-none focus:border-[#3B1F3F]"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 bg-[#3B1F3F] text-white text-sm hover:bg-[#2a152e] cursor-pointer whitespace-nowrap"
        >
          Cari Pesanan
        </button>
      </form>

      {loading ? (
        <div className="space-y-4">
          <div className="h-44 bg-[#EEEDEF] animate-pulse" />
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-[#EEEDEF]/60 p-12 text-center border border-[#8E8A93]/25">
          <p className="font-display text-2xl text-[#17141A] mb-2">Belum ada pesanan tersimpan</p>
          <p className="text-[15px] text-[#8E8A93] mb-6">
            Setelah checkout dari tas belanja, kode QRIS dan status pesanan Anda akan otomatis tampil di halaman ini.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({page: 'catalog'})}
            className="px-6 py-2.5 bg-[#B3101F] text-white text-sm hover:bg-[#920C18] cursor-pointer"
          >
            Lihat Katalog
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {orders.map((order) => {
            const items = itemsMap[order.id] || [];
            const canUpload =
              order.status === 'menunggu_bayar' || order.status === 'menunggu_verifikasi';
            const waUrl = resolveWhatsappUrl(
              storeSettings.whatsappLink,
              storeSettings.whatsappNumber,
              `Halo ${storeSettings.storeName || 'Noiree'}, saya ingin konfirmasi pesanan ${order.orderCode} atas nama ${order.buyerName}.`,
            );

            return (
              <article key={order.id} className="bg-white border border-[#8E8A93]/30 p-6 md:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#8E8A93]/20">
                  <div>
                    <p className="text-sm text-[#8E8A93]">
                      <span className="tabular-nums text-[#17141A] font-medium">{order.orderCode}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{formatDateTime(order.createdAt)}</span>
                    </p>
                    <p className="text-xs text-[#8E8A93] mt-0.5 select-all">ID Lacak: {order.id}</p>
                  </div>
                  <p className={`text-sm font-medium ${ORDER_STATUS_COLOR[order.status]}`}>
                    {ORDER_STATUS_LABELS[order.status]}
                  </p>
                </div>

                <div className="space-y-3">
                  {items.map((item, idx) => (
                    <div key={`${item.productId}-${idx}`} className="flex items-center gap-4">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-14 h-16 object-cover bg-[#EEEDEF] border border-[#8E8A93]/20 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-[16px] text-[#17141A] truncate">{item.name}</p>
                        <p className="text-sm text-[#8E8A93] tabular-nums">
                          {item.qty} × {formatRupiah(item.priceSnapshot)}
                        </p>
                      </div>
                      <p className="text-[15px] text-[#17141A] tabular-nums">
                        {formatRupiah(item.priceSnapshot * item.qty)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#8E8A93]/20">
                  <div className="space-y-2 text-[15px]">
                    <div className="flex justify-between">
                      <span className="text-[#8E8A93]">Subtotal Produk</span>
                      <span className="tabular-nums">{formatRupiah(order.subtotal)}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[#8E8A93]/20 font-medium text-[#3B1F3F]">
                      <span>Total Tagihan</span>
                      <span className="tabular-nums">{formatRupiah(order.totalAmount)}</span>
                    </div>
                    <p className="text-xs text-[#8E8A93] pt-2 leading-relaxed">
                      Penerima: {order.buyerName} · WA: {order.buyerPhone}
                      <br />
                      Alamat: {order.shippingAddress}
                    </p>
                    {order.adminNote && (
                      <p className="text-sm text-[#3B1F3F] pt-1">
                        Catatan Admin: {order.adminNote}
                      </p>
                    )}

                    {waUrl && (
                      <div className="pt-3">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2 border border-[#3B1F3F] text-sm text-[#3B1F3F] hover:bg-[#3B1F3F] hover:text-white transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>Konfirmasi via WhatsApp</span>
                        </a>
                      </div>
                    )}
                  </div>

                  {/* QRIS Digital Admin & Unggah Bukti */}
                  <div className="bg-[#EEEDEF]/60 border border-[#8E8A93]/25 p-5 space-y-3">
                    <p className="text-sm font-medium text-[#17141A]">
                      QRIS Digital {storeSettings.qrisMerchantName ? `— ${storeSettings.qrisMerchantName}` : ''}
                    </p>

                    {storeSettings.qrisImageUrl ? (
                      <img
                        src={storeSettings.qrisImageUrl}
                        alt="Kode QRIS Pembayaran Noiree"
                        referrerPolicy="no-referrer"
                        className="w-52 h-52 object-contain bg-white border border-[#8E8A93]/25 p-2"
                      />
                    ) : (
                      <p className="text-sm text-[#8E8A93] leading-relaxed">
                        Admin belum mengunggah gambar QRIS. Silakan hubungi WhatsApp penjual di sebelah kiri untuk menyelesaikan pembayaran.
                      </p>
                    )}

                    {storeSettings.paymentNote && (
                      <p className="text-xs text-[#8E8A93] leading-relaxed">{storeSettings.paymentNote}</p>
                    )}

                    {order.paymentProofUrl && (
                      <div className="pt-2">
                        <p className="text-xs text-[#8E8A93] mb-1">Bukti pembayaran Anda:</p>
                        <img
                          src={order.paymentProofUrl}
                          alt="Bukti bayar"
                          referrerPolicy="no-referrer"
                          className="w-32 h-32 object-cover bg-white border border-[#8E8A93]/30"
                        />
                      </div>
                    )}

                    {canUpload && (
                      <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#B3101F] text-white text-sm hover:bg-[#920C18] cursor-pointer transition-colors">
                        <Upload className="w-4 h-4" />
                        <span>
                          {uploadingId === order.id
                            ? 'Mengunggah...'
                            : order.paymentProofUrl
                              ? 'Ganti Bukti Bayar'
                              : 'Unggah Bukti Bayar'}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          disabled={uploadingId === order.id}
                          onChange={(e) => void handleUploadProof(order, e.target.files?.[0])}
                        />
                      </label>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
