import {collection, doc, getDoc, getDocs, limit, query, where} from 'firebase/firestore';
import {useCallback, useEffect, useState} from 'react';
import {ErrorBoundary} from './components/ErrorBoundary';
import {Footer} from './components/Footer';
import {Header} from './components/Header';
import {Toast, ToastMessage} from './components/Toast';
import {AuthProvider} from './context/AuthContext';
import {db} from './lib/firebase';
import {logErrorSafe, makeSafeId, recordSiteVisitOnce} from './lib/helpers';
import {AdminConsolePage} from './pages/AdminConsolePage';
import {CartPage} from './pages/CartPage';
import {CatalogPage} from './pages/CatalogPage';
import {HomePage} from './pages/HomePage';
import {PrivacyPolicyPage, TermsPage} from './pages/LegalPages';
import {ManageAccessPage} from './pages/ManageAccessPage';
import {OrdersPage} from './pages/OrdersPage';
import {ProductDetailPage} from './pages/ProductDetailPage';
import {
  AppRoute,
  CartItem,
  DEFAULT_STORE_SETTINGS,
  Product,
  SEEDED_PRODUCTS_META,
  StoreSettings,
} from './types';

const CART_STORAGE_KEY = 'noiree_visitor_cart_v2';

function fallbackPreviewProducts(): Product[] {
  return SEEDED_PRODUCTS_META.map((item) => ({
    ...item,
    isActive: true,
  }));
}

function NoireeShell() {
  const [route, setRoute] = useState<AppRoute>({page: 'home'});
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((text: string, tone: 'neutral' | 'error' | 'success' = 'neutral') => {
    setToast({id: makeSafeId('t'), text, tone});
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const loadStoreSettings = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, 'storeSettings', 'main'));
      if (snap.exists()) {
        setStoreSettings({
          ...DEFAULT_STORE_SETTINGS,
          ...(snap.data() as StoreSettings),
        });
      }
    } catch {
      // Gunakan default sementara sampai Admin menyimpan pengaturan
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setProductsLoading(true);
    try {
      const q = query(collection(db, 'products'), where('isActive', '==', true), limit(60));
      const snap = await getDocs(q);
      if (snap.empty) {
        setProducts(fallbackPreviewProducts());
      } else {
        setProducts(snap.docs.map((d) => d.data() as Product));
      }
    } catch (err) {
      setProducts(fallbackPreviewProducts());
      void logErrorSafe({
        source: 'catalog_fetch',
        code: 'products_load_error',
        error: err,
        path: 'products',
      });
    } finally {
      setProductsLoading(false);
    }
  }, []);

  useEffect(() => {
    void recordSiteVisitOnce();
    void loadStoreSettings();
    void loadProducts();
  }, [loadProducts, loadStoreSettings]);

  const persistCart = useCallback((next: CartItem[]) => {
    setCart(next);
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Abaikan jika penyimpanan lokal penuh
    }
  }, []);

  const handleAddToCart = useCallback(
    (product: Product, qty = 1) => {
      const existing = cart.find((item) => item.productId === product.id);
      let next: CartItem[];
      if (existing) {
        const mergedQty = Math.min(product.stock || 20, existing.qty + qty);
        next = cart.map((item) =>
          item.productId === product.id ? {...item, qty: mergedQty} : item,
        );
      } else {
        next = [
          ...cart,
          {
            productId: product.id,
            name: product.name,
            price: product.price,
            imageUrl: product.imageUrl,
            qty: Math.min(product.stock || 20, Math.max(1, qty)),
          },
        ];
      }
      persistCart(next);
      notify(`${product.name} ditambahkan ke tas belanja.`, 'success');
    },
    [cart, notify, persistCart],
  );

  const totalCartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#17141A]">
      <Header route={route} cartCount={totalCartCount} onNavigate={navigate} />

      <div className="flex-1">
        {route.page === 'home' && (
          <HomePage
            products={products}
            storeSettings={storeSettings}
            loading={productsLoading}
            onNavigate={navigate}
            onAddToCart={(p) => handleAddToCart(p, 1)}
          />
        )}

        {route.page === 'catalog' && (
          <CatalogPage
            products={products}
            loading={productsLoading}
            initialCategory={route.category}
            initialSearch={route.search}
            onNavigate={navigate}
            onAddToCart={(p) => handleAddToCart(p, 1)}
          />
        )}

        {route.page === 'product' && (
          <ProductDetailPage
            product={products.find((p) => p.id === route.productId)}
            storeSettings={storeSettings}
            onNavigate={navigate}
            onAddToCart={handleAddToCart}
          />
        )}

        {route.page === 'cart' && (
          <CartPage
            items={cart}
            onUpdateQty={(productId, qty) =>
              persistCart(cart.map((item) => (item.productId === productId ? {...item, qty} : item)))
            }
            onRemoveItem={(productId) => persistCart(cart.filter((item) => item.productId !== productId))}
            onClearCart={() => persistCart([])}
            onNavigate={navigate}
            onNotify={notify}
          />
        )}

        {route.page === 'track-order' && (
          <OrdersPage
            initialOrderId={route.orderId}
            storeSettings={storeSettings}
            onNavigate={navigate}
            onNotify={notify}
          />
        )}

        {route.page === 'manage-access' && (
          <ManageAccessPage onNavigate={navigate} onNotify={notify} />
        )}

        {route.page === 'admin' && (
          <AdminConsolePage
            storeSettings={storeSettings}
            onStoreSettingsChanged={loadStoreSettings}
            onProductsChanged={loadProducts}
            onNavigate={navigate}
            onNotify={notify}
          />
        )}

        {route.page === 'privacy' && <PrivacyPolicyPage />}
        {route.page === 'terms' && <TermsPage />}
      </div>

      <Footer storeSettings={storeSettings} onNavigate={navigate} />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <NoireeShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
