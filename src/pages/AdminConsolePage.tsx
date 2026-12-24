import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  BarChart3,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  QrCode,
  ShoppingBag,
  Trash2,
  Upload,
} from 'lucide-react';
import {useCallback, useEffect, useState} from 'react';
import {useAuth} from '../context/AuthContext';
import {db} from '../lib/firebase';
import {
  formatDateTime,
  formatRupiah,
  getTodayMetricId,
  logErrorSafe,
  makeSafeId,
  recordStockMovement,
  resolveWhatsappUrl,
  seedInitialCatalogByAdmin,
  uploadAdminImage,
} from '../lib/helpers';
import {
  AppRoute,
  ErrorLog,
  ORDER_STATUS_COLOR,
  ORDER_STATUS_LABELS,
  Order,
  PRODUCT_CATEGORIES,
  Product,
  ProductCategory,
  StockMovement,
  StoreSettings,
} from '../types';

type AdminTab = 'produk' | 'qris_wa' | 'pesanan_stok' | 'statistik';

interface AdminConsolePageProps {
  storeSettings: StoreSettings;
  onStoreSettingsChanged: () => Promise<void>;
  onProductsChanged: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
  onNotify: (text: string, tone?: 'neutral' | 'error' | 'success') => void;
}

export function AdminConsolePage({
  storeSettings,
  onStoreSettingsChanged,
  onProductsChanged,
  onNavigate,
  onNotify,
}: AdminConsolePageProps) {
  const {firebaseUser, isAdmin, signOutAdmin} = useAuth();
  const [tab, setTab] = useState<AdminTab>('qris_wa');

  // Data produk, pesanan, stok, statistik, error
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [errorLogs, setErrorLogs] = useState<ErrorLog[]>([]);
  const [globalVisits, setGlobalVisits] = useState(0);
  const [todayVisits, setTodayVisits] = useState(0);
  const [loading, setLoading] = useState(true);

  // Form Pengaturan QRIS & Link WA
  const [storeName, setStoreName] = useState(storeSettings.storeName || 'Noiree');
  const [whatsappLink, setWhatsappLink] = useState(storeSettings.whatsappLink || '');
  const [whatsappNumber, setWhatsappNumber] = useState(storeSettings.whatsappNumber || '');
  const [qrisImageUrl, setQrisImageUrl] = useState(storeSettings.qrisImageUrl || '');
  const [qrisMerchantName, setQrisMerchantName] = useState(storeSettings.qrisMerchantName || '');
  const [paymentNote, setPaymentNote] = useState(storeSettings.paymentNote || '');
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingQris, setUploadingQris] = useState(false);

  // Form Tambah / Ubah Produk
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState<ProductCategory>('Jacquard');
  const [pMaterial, setPMaterial] = useState('100% Sutra Jacquard');
  const [pColorTone, setPColorTone] = useState('');
  const [pPrice, setPPrice] = useState('');
  const [pStock, setPStock] = useState('10');
  const [pWaLink, setPWaLink] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pImageUrl, setPImageUrl] = useState('');
  const [pActive, setPActive] = useState(true);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingProductImg, setUploadingProductImg] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Form Catat Stok Masuk / Keluar
  const [stkProductId, setStkProductId] = useState('');
  const [stkType, setStkType] = useState<'masuk' | 'keluar'>('masuk');
  const [stkQty, setStkQty] = useState('1');
  const [stkNote, setStkNote] = useState('');
  const [savingStock, setSavingStock] = useState(false);

  useEffect(() => {
    setStoreName(storeSettings.storeName || 'Noiree');
    setWhatsappLink(storeSettings.whatsappLink || '');
    setWhatsappNumber(storeSettings.whatsappNumber || '');
    setQrisImageUrl(storeSettings.qrisImageUrl || '');
    setQrisMerchantName(storeSettings.qrisMerchantName || '');
    setPaymentNote(storeSettings.paymentNote || '');
  }, [storeSettings]);

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [prodSnap, ordSnap, movSnap, errSnap, gMetric, dMetric] = await Promise.all([
        getDocs(query(collection(db, 'products'), limit(80))),
        getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(60))),
        getDocs(query(collection(db, 'stockMovements'), orderBy('createdAt', 'desc'), limit(50))),
        getDocs(query(collection(db, 'errorLogs'), orderBy('createdAt', 'desc'), limit(40))),
        getDoc(doc(db, 'siteMetrics', 'global')),
        getDoc(doc(db, 'siteMetrics', getTodayMetricId())),
      ]);

      const prodList = prodSnap.docs.map((d) => d.data() as Product);
      setProducts(prodList);
      if (prodList.length > 0 && !stkProductId) {
        setStkProductId(prodList[0].id);
      }
      setOrders(ordSnap.docs.map((d) => d.data() as Order));
      setMovements(movSnap.docs.map((d) => d.data() as StockMovement));
      setErrorLogs(errSnap.docs.map((d) => ({id: d.id, ...(d.data() as Omit<ErrorLog, 'id'>)})));
      setGlobalVisits(gMetric.exists() ? Number(gMetric.data().visits || 0) : 0);
      setTodayVisits(dMetric.exists() ? Number(dMetric.data().visits || 0) : 0);
    } catch (err) {
      void logErrorSafe({
        source: 'admin_console_load',
        code: 'load_failed',
        error: err,
        path: 'admin',
      });
      onNotify('Sebagian data gagal dimuat. Coba muat ulang halaman.', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, onNotify, stkProductId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  if (!isAdmin || !firebaseUser) {
    return (
      <main className="max-w-[560px] mx-auto px-5 md:px-8 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl text-[#17141A]">Panel Admin Terkunci</h1>
        <p className="text-[15px] text-[#8E8A93]">
          Halaman ini hanya dapat diakses oleh satu Admin pemilik toko Noiree.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({page: 'manage-access'})}
          className="px-6 py-2.5 bg-[#3B1F3F] text-white text-sm hover:bg-[#2a152e] cursor-pointer"
        >
          Masuk Admin
        </button>
      </main>
    );
  }

  const resetProductForm = () => {
    setEditingId(null);
    setPName('');
    setPCategory('Jacquard');
    setPMaterial('100% Sutra Jacquard');
    setPColorTone('');
    setPPrice('');
    setPStock('10');
    setPWaLink('');
    setPDesc('');
    setPImageUrl('');
    setPActive(true);
  };

  const handleEditProduct = (p: Product) => {
    setEditingId(p.id);
    setPName(p.name);
    setPCategory(p.category);
    setPMaterial(p.material);
    setPColorTone(p.colorTone || '');
    setPPrice(String(p.price));
    setPStock(String(p.stock));
    setPWaLink(p.whatsappLink || p.whatsappNumber || '');
    setPDesc(p.description);
    setPImageUrl(p.imageUrl);
    setPActive(p.isActive);
    setTab('produk');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleUploadQris = async (file: File | undefined) => {
    if (!file) return;
    setUploadingQris(true);
    try {
      const url = await uploadAdminImage(file, 'qris');
      setQrisImageUrl(url);
      onNotify('Gambar QRIS berhasil diunggah. Klik "Simpan QRIS & Link WA" untuk menerapkan.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengunggah gambar QRIS.', 'error');
    } finally {
      setUploadingQris(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await setDoc(
        doc(db, 'storeSettings', 'main'),
        {
          storeName: storeName.trim() || 'Noiree',
          whatsappLink: whatsappLink.trim().slice(0, 300),
          whatsappNumber: whatsappNumber.trim().slice(0, 40),
          qrisImageUrl: qrisImageUrl.trim(),
          qrisMerchantName: qrisMerchantName.trim().slice(0, 120),
          paymentNote: paymentNote.trim().slice(0, 300),
          updatedAt: serverTimestamp(),
          updatedBy: firebaseUser.uid,
        },
        {merge: true},
      );
      await onStoreSettingsChanged();
      onNotify('Pengaturan QRIS dan link WhatsApp berhasil disimpan & tampil di website.', 'success');
    } catch (err) {
      void logErrorSafe({
        source: 'admin_save_settings',
        code: 'save_failed',
        error: err,
        path: 'storeSettings/main',
      });
      onNotify('Gagal menyimpan pengaturan toko.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleUploadProductImage = async (file: File | undefined) => {
    if (!file) return;
    setUploadingProductImg(true);
    try {
      const url = await uploadAdminImage(file, 'product');
      setPImageUrl(url);
      onNotify('Foto produk berhasil diunggah.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengunggah foto produk.', 'error');
    } finally {
      setUploadingProductImg(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Math.max(0, Math.round(Number(pPrice) || 0));
    const numericStock = Math.max(0, Math.round(Number(pStock) || 0));
    if (!pName.trim() || numericPrice <= 0) {
      onNotify('Nama produk dan harga wajib diisi.', 'error');
      return;
    }
    if (!pImageUrl.trim()) {
      onNotify('Silakan unggah foto produk terlebih dahulu.', 'error');
      return;
    }

    setSavingProduct(true);
    try {
      const id = editingId || makeSafeId('prd');
      const existing = products.find((item) => item.id === editingId);
      await setDoc(
        doc(db, 'products', id),
        {
          id,
          name: pName.trim().slice(0, 120),
          category: pCategory,
          material: pMaterial.trim().slice(0, 100) || 'Sutra',
          colorTone: pColorTone.trim().slice(0, 60),
          price: numericPrice,
          stock: numericStock,
          whatsappLink: pWaLink.trim().slice(0, 300),
          description: pDesc.trim().slice(0, 1500) || 'Dasi buatan tangan Noiree.',
          imageUrl: pImageUrl.trim(),
          isActive: pActive,
          managedByUid: firebaseUser.uid,
          updatedAt: serverTimestamp(),
          ...(editingId ? {} : {createdAt: serverTimestamp()}),
        },
        {merge: true},
      );

      if (!existing) {
        await recordStockMovement({
          productId: id,
          productName: pName.trim(),
          type: 'masuk',
          qty: numericStock,
          stockAfter: numericStock,
          note: 'Stok awal produk baru',
          actorUid: firebaseUser.uid,
          actorName: firebaseUser.email || 'Admin',
        });
      } else if (existing.stock !== numericStock) {
        const diff = Math.abs(numericStock - existing.stock);
        await recordStockMovement({
          productId: id,
          productName: pName.trim(),
          type: numericStock > existing.stock ? 'masuk' : 'keluar',
          qty: diff,
          stockAfter: numericStock,
          note: 'Penyesuaian stok dari edit produk',
          actorUid: firebaseUser.uid,
          actorName: firebaseUser.email || 'Admin',
        });
      }

      onNotify(editingId ? 'Produk berhasil diperbarui.' : 'Produk baru berhasil ditambahkan.', 'success');
      resetProductForm();
      await Promise.all([loadAll(), onProductsChanged()]);
    } catch (err) {
      void logErrorSafe({
        source: 'admin_save_product',
        code: 'save_failed',
        error: err,
        path: 'products',
      });
      onNotify('Gagal menyimpan produk.', 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    try {
      await deleteDoc(doc(db, 'products', product.id));
      onNotify(`Produk "${product.name}" dihapus.`, 'neutral');
      await Promise.all([loadAll(), onProductsChanged()]);
    } catch {
      onNotify('Gagal menghapus produk.', 'error');
    }
  };

  const handleSeedProducts = async () => {
    setSeeding(true);
    try {
      const count = await seedInitialCatalogByAdmin(
        firebaseUser.uid,
        firebaseUser.email || 'Admin',
        whatsappLink.trim(),
      );
      onNotify(`${count} produk contoh berhasil dimuat ke katalog.`, 'success');
      await Promise.all([loadAll(), onProductsChanged()]);
    } catch {
      onNotify('Gagal memuat produk contoh.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleStockMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = products.find((p) => p.id === stkProductId);
    const qty = Math.max(1, Math.round(Number(stkQty) || 0));
    if (!target) {
      onNotify('Pilih produk terlebih dahulu.', 'error');
      return;
    }
    const nextStock = stkType === 'masuk' ? target.stock + qty : Math.max(0, target.stock - qty);
    setSavingStock(true);
    try {
      await updateDoc(doc(db, 'products', target.id), {
        stock: nextStock,
        updatedAt: serverTimestamp(),
      });
      await recordStockMovement({
        productId: target.id,
        productName: target.name,
        type: stkType,
        qty,
        stockAfter: nextStock,
        note: stkNote.trim() || (stkType === 'masuk' ? 'Barang masuk' : 'Barang keluar'),
        actorUid: firebaseUser.uid,
        actorName: firebaseUser.email || 'Admin',
      });
      setStkNote('');
      setStkQty('1');
      onNotify(`Stok "${target.name}" diperbarui menjadi ${nextStock}.`, 'success');
      await Promise.all([loadAll(), onProductsChanged()]);
    } catch {
      onNotify('Gagal mencatat mutasi stok.', 'error');
    } finally {
      setSavingStock(false);
    }
  };

  const handleOrderStatus = async (order: Order, status: Order['status'], adminNote?: string) => {
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status,
        ...(adminNote !== undefined ? {adminNote: adminNote.slice(0, 240)} : {}),
        updatedAt: serverTimestamp(),
      });
      onNotify(`Status ${order.orderCode} diubah menjadi ${ORDER_STATUS_LABELS[status]}.`, 'success');
      await loadAll();
    } catch {
      onNotify('Gagal memperbarui status pesanan.', 'error');
    }
  };

  const previewWaUrl = resolveWhatsappUrl(whatsappLink, whatsappNumber);

  const tabs: {id: AdminTab; label: string; icon: React.ReactNode}[] = [
    {id: 'qris_wa', label: 'QRIS & Link WA', icon: <QrCode className="w-4 h-4" />},
    {id: 'produk', label: 'Produk', icon: <Package className="w-4 h-4" />},
    {id: 'pesanan_stok', label: 'Pesanan & Stok', icon: <ShoppingBag className="w-4 h-4" />},
    {id: 'statistik', label: 'Statistik & Error', icon: <BarChart3 className="w-4 h-4" />},
  ];

  return (
    <main className="max-w-[1200px] mx-auto px-5 md:px-8 py-10 md:py-14">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#8E8A93]/25 mb-8">
        <div>
          <p className="text-sm text-[#3B1F3F] mb-1">Admin Tunggal · {firebaseUser.email}</p>
          <h1 className="font-display text-4xl text-[#17141A]">Panel Admin Noiree</h1>
        </div>
        <button
          type="button"
          onClick={async () => {
            await signOutAdmin();
            onNavigate({page: 'home'});
          }}
          className="inline-flex items-center gap-2 px-4 py-2 border border-[#8E8A93]/40 text-sm text-[#17141A] hover:border-[#B3101F] hover:text-[#B3101F] cursor-pointer self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar Admin</span>
        </button>
      </div>

      {/* Tab Navigasi */}
      <div className="flex flex-wrap gap-2 mb-10 border-b border-[#8E8A93]/20 pb-3">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm transition-colors cursor-pointer whitespace-nowrap ${
              tab === item.id
                ? 'bg-[#3B1F3F] text-white'
                : 'bg-[#EEEDEF] text-[#17141A] hover:bg-[#3B1F3F]/10'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {/* Tab 1: QRIS & Link WhatsApp */}
      {tab === 'qris_wa' && (
        <form onSubmit={handleSaveSettings} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-white border border-[#8E8A93]/30 p-6 md:p-8 space-y-6">
            <div>
              <h2 className="font-display text-2xl text-[#17141A] mb-1">
                Tempat Pasang QRIS & Link WhatsApp
              </h2>
              <p className="text-sm text-[#8E8A93]">
                Gambar QRIS dan link WhatsApp yang disimpan di sini akan langsung muncul di Beranda, halaman Produk, halaman Pembayaran Pesanan, dan Footer.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm text-[#17141A] mb-1">Nama Toko</label>
                <input
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-[15px] focus:outline-none focus:border-[#3B1F3F]"
                  placeholder="Noiree"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#17141A] mb-1">
                  Link WhatsApp Admin
                </label>
                <input
                  type="text"
                  value={whatsappLink}
                  onChange={(e) => setWhatsappLink(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-[15px] focus:outline-none focus:border-[#3B1F3F]"
                  placeholder="Contoh: https://wa.me/6281234567890"
                />
                <p className="text-xs text-[#8E8A93] mt-1">
                  Tempel link WhatsApp lengkap (seperti https://wa.me/628...) atau cukup nomor WhatsApp aktif Anda.
                </p>
              </div>

              <div>
                <label className="block text-sm text-[#17141A] mb-1">
                  Nomor WhatsApp (Opsional)
                </label>
                <input
                  type="text"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-[15px] focus:outline-none focus:border-[#3B1F3F]"
                  placeholder="Contoh: 081234567890"
                />
              </div>

              <div className="pt-2 border-t border-[#8E8A93]/20 space-y-4">
                <div>
                  <label className="block text-sm text-[#17141A] mb-1">Nama Merchant QRIS</label>
                  <input
                    type="text"
                    value={qrisMerchantName}
                    onChange={(e) => setQrisMerchantName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-[15px] focus:outline-none focus:border-[#3B1F3F]"
                    placeholder="Contoh: Noiree Atelier"
                  />
                </div>

                <div>
                  <label className="block text-sm text-[#17141A] mb-1">Catatan Pembayaran</label>
                  <textarea
                    rows={3}
                    value={paymentNote}
                    onChange={(e) => setPaymentNote(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-[15px] focus:outline-none focus:border-[#3B1F3F]"
                    placeholder="Pindai QRIS sesuai total tagihan lalu unggah bukti bayar..."
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="px-7 py-3 bg-[#B3101F] text-white text-[15px] font-medium hover:bg-[#920C18] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {savingSettings ? 'Menyimpan...' : 'Simpan QRIS & Link WA'}
            </button>
          </div>

          {/* Kolom Pratinjau & Unggah QRIS */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#EEEDEF]/70 border border-[#8E8A93]/30 p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#17141A]">
                <QrCode className="w-5 h-5 text-[#3B1F3F]" />
                <p className="font-display text-2xl">Unggah Gambar QRIS</p>
              </div>

              <div className="bg-white border border-[#8E8A93]/25 p-4 flex items-center justify-center min-h-[240px]">
                {qrisImageUrl ? (
                  <img
                    src={qrisImageUrl}
                    alt="Pratinjau QRIS Admin"
                    referrerPolicy="no-referrer"
                    className="max-h-60 object-contain"
                  />
                ) : (
                  <p className="text-sm text-[#8E8A93] text-center px-4">
                    Belum ada gambar QRIS. Unggah file JPG, PNG, atau WebP (maks 2 MB).
                  </p>
                )}
              </div>

              <label className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#3B1F3F] text-white text-sm hover:bg-[#2a152e] cursor-pointer transition-colors">
                <Upload className="w-4 h-4" />
                <span>{uploadingQris ? 'Mengunggah...' : qrisImageUrl ? 'Ganti Gambar QRIS' : 'Pilih Gambar QRIS'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={uploadingQris}
                  onChange={(e) => void handleUploadQris(e.target.files?.[0])}
                />
              </label>
            </div>

            <div className="bg-white border border-[#8E8A93]/30 p-6 space-y-3">
              <div className="flex items-center gap-2 text-[#17141A]">
                <MessageCircle className="w-5 h-5 text-[#3B1F3F]" />
                <p className="font-medium text-[15px]">Uji Link WhatsApp</p>
              </div>
              {previewWaUrl ? (
                <a
                  href={previewWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm text-[#3B1F3F] hover:text-[#B3101F] underline break-all"
                >
                  {previewWaUrl}
                </a>
              ) : (
                <p className="text-sm text-[#8E8A93]">
                  Isi kolom Link WhatsApp di samping untuk melihat pratinjau tautan aktif.
                </p>
              )}
            </div>
          </div>
        </form>
      )}

      {/* Tab 2: Kelola Produk */}
      {tab === 'produk' && (
        <div className="space-y-10">
          <form onSubmit={handleSaveProduct} className="bg-white border border-[#8E8A93]/30 p-6 md:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#8E8A93]/20">
              <h2 className="font-display text-2xl text-[#17141A]">
                {editingId ? 'Ubah Produk' : 'Tambah Produk Baru'}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={resetProductForm}
                  className="text-sm text-[#8E8A93] hover:text-[#17141A] cursor-pointer"
                >
                  Batal ubah
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-[#17141A] mb-1">Nama Produk</label>
                <input
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-[15px]"
                  placeholder="Contoh: Dasi Sutra Obsidian"
                />
              </div>
              <div>
                <label className="block text-sm text-[#17141A] mb-1">Kategori</label>
                <select
                  value={pCategory}
                  onChange={(e) => setPCategory(e.target.value as ProductCategory)}
                  className="w-full px-3.5 py-2.5 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-[15px]"
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-[#17141A] mb-1">Harga (Rupiah)</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={pPrice}
                  onChange={(e) => setPPrice(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-[15px] tabular-nums"
                  placeholder="385000"
                />
              </div>
              <div>
                <label className="block text-sm text-[#17141A] mb-1">Stok Tersedia</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={pStock}
                  onChange={(e) => setPStock(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-[15px] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-sm text-[#17141A] mb-1">Bahan</label>
                <input
                  type="text"
                  value={pMaterial}
                  onChange={(e) => setPMaterial(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-[15px]"
                />
              </div>
              <div>
                <label className="block text-sm text-[#17141A] mb-1">Warna</label>
                <input
                  type="text"
                  value={pColorTone}
                  onChange={(e) => setPColorTone(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-[15px]"
                  placeholder="Contoh: Hitam Obsidian"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm text-[#17141A] mb-1">
                  Link WhatsApp Khusus Produk (Opsional — jika kosong otomatis pakai Link WA toko)
                </label>
                <input
                  type="text"
                  value={pWaLink}
                  onChange={(e) => setPWaLink(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-[15px]"
                  placeholder="https://wa.me/628..."
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm text-[#17141A] mb-1">Deskripsi</label>
                <textarea
                  rows={3}
                  value={pDesc}
                  onChange={(e) => setPDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-[15px]"
                  placeholder="Ceritakan bahan, detail jahitan, dan ukuran dasi..."
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <label className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#3B1F3F] text-sm text-[#3B1F3F] hover:bg-[#3B1F3F] hover:text-white cursor-pointer transition-colors">
                <Upload className="w-4 h-4" />
                <span>{uploadingProductImg ? 'Mengunggah...' : pImageUrl ? 'Ganti Foto Produk' : 'Unggah Foto Produk'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={uploadingProductImg}
                  onChange={(e) => void handleUploadProductImage(e.target.files?.[0])}
                />
              </label>

              {pImageUrl && (
                <img
                  src={pImageUrl}
                  alt="Pratinjau foto produk"
                  referrerPolicy="no-referrer"
                  className="w-12 h-16 object-cover border border-[#8E8A93]/30"
                />
              )}

              <label className="inline-flex items-center gap-2 text-sm text-[#17141A] ml-auto">
                <input
                  type="checkbox"
                  checked={pActive}
                  onChange={(e) => setPActive(e.target.checked)}
                />
                <span>Tampilkan di katalog</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={savingProduct}
              className="inline-flex items-center gap-2 px-7 py-3 bg-[#B3101F] text-white text-sm font-medium hover:bg-[#920C18] transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{savingProduct ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambahkan Produk'}</span>
            </button>
          </form>

          {/* Daftar Produk */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-2xl text-[#17141A]">
                Daftar Produk ({products.length})
              </h3>
              {products.length === 0 && (
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleSeedProducts()}
                  className="px-4 py-2 border border-[#3B1F3F] text-sm text-[#3B1F3F] hover:bg-[#3B1F3F] hover:text-white cursor-pointer"
                >
                  {seeding ? 'Memuat...' : 'Muat 4 Produk Contoh'}
                </button>
              )}
            </div>

            {loading ? (
              <div className="h-32 bg-[#EEEDEF] animate-pulse" />
            ) : products.length === 0 ? (
              <p className="text-sm text-[#8E8A93] bg-[#EEEDEF]/60 p-6 border border-[#8E8A93]/20">
                Belum ada produk di database. Tambahkan produk baru di atas atau muat 4 produk contoh.
              </p>
            ) : (
              <div className="overflow-x-auto bg-white border border-[#8E8A93]/25">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#EEEDEF]/70 text-[#8E8A93] border-b border-[#8E8A93]/25">
                    <tr>
                      <th className="py-3 px-4 font-normal">Produk</th>
                      <th className="py-3 px-4 font-normal">Kategori</th>
                      <th className="py-3 px-4 font-normal">Harga</th>
                      <th className="py-3 px-4 font-normal">Stok</th>
                      <th className="py-3 px-4 font-normal">Status</th>
                      <th className="py-3 px-4 font-normal text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#8E8A93]/15">
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4 flex items-center gap-3">
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="w-10 h-12 object-cover bg-[#EEEDEF] border border-[#8E8A93]/20 shrink-0"
                          />
                          <span className="font-medium text-[#17141A]">{p.name}</span>
                        </td>
                        <td className="py-3 px-4 text-[#8E8A93]">{p.category}</td>
                        <td className="py-3 px-4 tabular-nums">{formatRupiah(p.price)}</td>
                        <td className="py-3 px-4 tabular-nums">{p.stock}</td>
                        <td className="py-3 px-4">{p.isActive ? 'Aktif' : 'Disembunyikan'}</td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                          <button
                            type="button"
                            onClick={() => handleEditProduct(p)}
                            className="text-[#3B1F3F] hover:underline cursor-pointer"
                          >
                            Ubah
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteProduct(p)}
                            className="inline-flex items-center gap-1 text-[#B3101F] hover:underline cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Pesanan Masuk & Mutasi Stok */}
      {tab === 'pesanan_stok' && (
        <div className="space-y-12">
          {/* Daftar Pesanan */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl text-[#17141A]">Pesanan Masuk ({orders.length})</h2>
            {orders.length === 0 ? (
              <p className="text-sm text-[#8E8A93] bg-[#EEEDEF]/60 p-6 border border-[#8E8A93]/20">
                Belum ada pesanan dari pengunjung.
              </p>
            ) : (
              <div className="space-y-4">
                {orders.map((ord) => (
                  <article key={ord.id} className="bg-white border border-[#8E8A93]/30 p-5 md:p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#8E8A93]/20">
                      <div>
                        <p className="text-sm">
                          <span className="font-medium text-[#17141A] tabular-nums">{ord.orderCode}</span>
                          <span className="text-[#8E8A93]"> · {formatDateTime(ord.createdAt)}</span>
                        </p>
                        <p className="text-sm text-[#8E8A93]">
                          {ord.buyerName} · {ord.buyerPhone}
                        </p>
                      </div>
                      <p className={`text-sm font-medium ${ORDER_STATUS_COLOR[ord.status]}`}>
                        {ORDER_STATUS_LABELS[ord.status]}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 justify-between">
                      <div className="space-y-1 text-sm">
                        <p className="text-[#17141A]">{ord.itemsSummary || 'Pesanan Noiree'}</p>
                        <p className="text-[#3B1F3F] font-medium tabular-nums">
                          Total: {formatRupiah(ord.totalAmount)}
                        </p>
                        <p className="text-[#8E8A93]">Alamat: {ord.shippingAddress}</p>
                        {ord.notes && <p className="text-[#8E8A93]">Catatan pembeli: {ord.notes}</p>}
                      </div>

                      {ord.paymentProofUrl && (
                        <a
                          href={ord.paymentProofUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0"
                        >
                          <img
                            src={ord.paymentProofUrl}
                            alt="Bukti bayar QRIS"
                            referrerPolicy="no-referrer"
                            className="w-24 h-24 object-cover border border-[#8E8A93]/30"
                          />
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      {(['diproses', 'dikirim', 'selesai', 'dibatalkan'] as Order['status'][]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => void handleOrderStatus(ord, st)}
                          className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                            ord.status === st
                              ? 'bg-[#3B1F3F] text-white border-[#3B1F3F]'
                              : 'border-[#8E8A93]/35 text-[#17141A] hover:border-[#3B1F3F]'
                          }`}
                        >
                          {ORDER_STATUS_LABELS[st]}
                        </button>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Catat Stok Masuk / Keluar */}
          <section className="space-y-5">
            <h2 className="font-display text-2xl text-[#17141A]">Catat Barang Masuk / Keluar</h2>
            <form onSubmit={handleStockMovement} className="bg-white border border-[#8E8A93]/30 p-6 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
              <div className="md:col-span-2">
                <label className="block text-xs text-[#8E8A93] mb-1">Produk</label>
                <select
                  value={stkProductId}
                  onChange={(e) => setStkProductId(e.target.value)}
                  className="w-full px-3 py-2 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-sm"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Stok {p.stock})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#8E8A93] mb-1">Jenis</label>
                <select
                  value={stkType}
                  onChange={(e) => setStkType(e.target.value as 'masuk' | 'keluar')}
                  className="w-full px-3 py-2 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-sm"
                >
                  <option value="masuk">Stok Masuk</option>
                  <option value="keluar">Stok Keluar</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#8E8A93] mb-1">Jumlah</label>
                <input
                  type="number"
                  min={1}
                  value={stkQty}
                  onChange={(e) => setStkQty(e.target.value)}
                  className="w-full px-3 py-2 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-sm tabular-nums"
                />
              </div>
              <button
                type="submit"
                disabled={savingStock || products.length === 0}
                className="px-4 py-2 bg-[#3B1F3F] text-white text-sm hover:bg-[#2a152e] disabled:opacity-50 cursor-pointer"
              >
                {savingStock ? 'Menyimpan...' : 'Catat Stok'}
              </button>
              <div className="md:col-span-5">
                <input
                  type="text"
                  value={stkNote}
                  onChange={(e) => setStkNote(e.target.value)}
                  placeholder="Catatan opsional (misal: restok dari penjahit / pesanan offline)"
                  className="w-full px-3 py-2 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-sm"
                />
              </div>
            </form>

            {movements.length > 0 && (
              <div className="overflow-x-auto bg-white border border-[#8E8A93]/25">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#EEEDEF]/70 text-[#8E8A93] border-b border-[#8E8A93]/25">
                    <tr>
                      <th className="py-2.5 px-4 font-normal">Waktu</th>
                      <th className="py-2.5 px-4 font-normal">Produk</th>
                      <th className="py-2.5 px-4 font-normal">Jenis</th>
                      <th className="py-2.5 px-4 font-normal">Jumlah</th>
                      <th className="py-2.5 px-4 font-normal">Sisa Stok</th>
                      <th className="py-2.5 px-4 font-normal">Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#8E8A93]/15">
                    {movements.map((m) => (
                      <tr key={m.id}>
                        <td className="py-2.5 px-4 text-[#8E8A93] whitespace-nowrap">{formatDateTime(m.createdAt)}</td>
                        <td className="py-2.5 px-4 font-medium">{m.productName}</td>
                        <td className="py-2.5 px-4 capitalize">{m.type}</td>
                        <td className="py-2.5 px-4 tabular-nums">{m.qty}</td>
                        <td className="py-2.5 px-4 tabular-nums">{m.stockAfter}</td>
                        <td className="py-2.5 px-4 text-[#8E8A93]">{m.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 4: Statistik & Error */}
      {tab === 'statistik' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#EEEDEF]/70 border border-[#8E8A93]/25 p-5">
              <p className="text-xs text-[#8E8A93] mb-1">Total Web Dibuka</p>
              <p className="font-display text-3xl text-[#17141A] tabular-nums">{globalVisits}</p>
            </div>
            <div className="bg-[#EEEDEF]/70 border border-[#8E8A93]/25 p-5">
              <p className="text-xs text-[#8E8A93] mb-1">Kunjungan Hari Ini</p>
              <p className="font-display text-3xl text-[#17141A] tabular-nums">{todayVisits}</p>
            </div>
            <div className="bg-[#EEEDEF]/70 border border-[#8E8A93]/25 p-5">
              <p className="text-xs text-[#8E8A93] mb-1">Total Pesanan</p>
              <p className="font-display text-3xl text-[#3B1F3F] tabular-nums">{orders.length}</p>
            </div>
            <div className="bg-[#EEEDEF]/70 border border-[#8E8A93]/25 p-5">
              <p className="text-xs text-[#8E8A93] mb-1">Catatan Error</p>
              <p className="font-display text-3xl text-[#B3101F] tabular-nums">{errorLogs.length}</p>
            </div>
          </div>

          <section className="space-y-3">
            <h2 className="font-display text-2xl text-[#17141A]">Log Error Sistem</h2>
            {errorLogs.length === 0 ? (
              <p className="text-sm text-[#8E8A93] bg-[#EEEDEF]/60 p-6 border border-[#8E8A93]/20">
                Tidak ada error sistem tercatat saat ini.
              </p>
            ) : (
              <div className="overflow-x-auto bg-white border border-[#8E8A93]/25">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#EEEDEF]/70 text-[#8E8A93] border-b border-[#8E8A93]/25">
                    <tr>
                      <th className="py-2.5 px-4 font-normal">Waktu</th>
                      <th className="py-2.5 px-4 font-normal">Sumber</th>
                      <th className="py-2.5 px-4 font-normal">Kode</th>
                      <th className="py-2.5 px-4 font-normal">Pesan Aman</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#8E8A93]/15">
                    {errorLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-2.5 px-4 text-[#8E8A93] whitespace-nowrap">{formatDateTime(log.createdAt)}</td>
                        <td className="py-2.5 px-4">{log.source}</td>
                        <td className="py-2.5 px-4 text-[#B3101F]">{log.code}</td>
                        <td className="py-2.5 px-4 text-[#17141A]/85">{log.safeMessage}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
