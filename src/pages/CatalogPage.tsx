import {Search} from 'lucide-react';
import {useMemo, useState} from 'react';
import {ArchFrame} from '../components/ArchFrame';
import {formatRupiah} from '../lib/helpers';
import {AppRoute, PRODUCT_CATEGORIES, Product, ProductCategory} from '../types';

interface CatalogPageProps {
  products: Product[];
  loading: boolean;
  initialCategory?: ProductCategory | 'Semua';
  initialSearch?: string;
  onNavigate: (route: AppRoute) => void;
  onAddToCart: (product: Product) => void;
}

export function CatalogPage({
  products,
  loading,
  initialCategory = 'Semua',
  initialSearch = '',
  onNavigate,
  onAddToCart,
}: CatalogPageProps) {
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState<ProductCategory | 'Semua'>(initialCategory);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [sortBy, setSortBy] = useState<'terbaru' | 'termurah' | 'termahal'>('terbaru');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((item) => {
      if (!item.isActive) return false;
      if (category !== 'Semua' && item.category !== category) return false;
      if (onlyInStock && item.stock <= 0) return false;
      if (q) {
        const hay = `${item.name} ${item.material} ${item.category} ${item.colorTone || ''} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'termurah') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'termahal') return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [products, search, category, onlyInStock, sortBy]);

  return (
    <main className="max-w-[1200px] mx-auto px-5 md:px-8 py-12 md:py-16">
      <div className="mb-10 pb-6 border-b border-[#8E8A93]/25 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[#8E8A93] mb-1">Koleksi Lengkap</p>
          <h1 className="font-display text-4xl md:text-5xl text-[#17141A]">Katalog Dasi Noiree</h1>
        </div>
        <p className="text-[15px] text-[#8E8A93] tabular-nums">
          Menampilkan {filtered.length} dari {products.filter((p) => p.isActive).length} produk
        </p>
      </div>

      {/* Bar Pencarian & Filter */}
      <div className="space-y-5 mb-12">
        <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#8E8A93] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama dasi, bahan, atau warna..."
              className="w-full pl-10 pr-4 py-2.5 bg-[#EEEDEF]/60 border border-[#8E8A93]/35 text-[#17141A] placeholder:text-[#8E8A93] focus:outline-none focus:border-[#3B1F3F] text-[15px]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-[15px] text-[#17141A] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyInStock}
                onChange={(e) => setOnlyInStock(e.target.checked)}
                className="accent-[#3B1F3F] w-4 h-4"
              />
              <span>Hanya stok tersedia</span>
            </label>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'terbaru' | 'termurah' | 'termahal')}
              aria-label="Urutkan produk"
              className="px-3.5 py-2 bg-white border border-[#8E8A93]/35 text-[15px] text-[#17141A] focus:outline-none focus:border-[#3B1F3F]"
            >
              <option value="terbaru">Urutan: Terbaru</option>
              <option value="termurah">Harga: Termurah</option>
              <option value="termahal">Harga: Termahal</option>
            </select>
          </div>
        </div>

        {/* Tab Kategori Interaktif */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EEEDEF] w-fit">
          {(['Semua', ...PRODUCT_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 text-sm whitespace-nowrap transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-white text-[#3B1F3F] font-medium shadow-sm'
                  : 'text-[#17141A]/75 hover:text-[#17141A]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Produk */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="animate-pulse">
              <div className="aspect-[3/4] bg-[#EEEDEF] rounded-t-full mb-4" />
              <div className="h-4 w-2/3 bg-[#EEEDEF] mb-2" />
              <div className="h-4 w-1/3 bg-[#EEEDEF]" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center bg-[#EEEDEF]/50 border border-[#8E8A93]/20">
          <p className="font-display text-2xl text-[#17141A] mb-2">Tidak ada dasi yang cocok</p>
          <p className="text-[15px] text-[#8E8A93] mb-6">
            Coba ubah kata kunci pencarian atau pilih kategori lain.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('Semua');
              setOnlyInStock(false);
            }}
            className="px-5 py-2.5 border border-[#3B1F3F] text-[#3B1F3F] text-sm hover:bg-[#3B1F3F] hover:text-white transition-colors cursor-pointer"
          >
            Atur Ulang Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
          {filtered.map((product) => (
            <article key={product.id} className="group flex flex-col">
              <button
                type="button"
                onClick={() => onNavigate({page: 'product', productId: product.id})}
                className="text-left block cursor-pointer transition-transform duration-200 group-hover:-translate-y-0.5"
              >
                <ArchFrame src={product.imageUrl} alt={product.name} className="mb-4" />
                <p className="text-xs text-[#8E8A93] mb-1">
                  {product.category} <span aria-hidden="true">·</span> {product.material}
                </p>
                <h2 className="text-[19px] font-medium text-[#17141A] group-hover:text-[#3B1F3F] transition-colors leading-snug mb-1">
                  {product.name}
                </h2>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[15px] text-[#3B1F3F] tabular-nums">{formatRupiah(product.price)}</p>
                  <p className="text-xs text-[#8E8A93] tabular-nums">
                    {product.stock > 0 ? `Stok ${product.stock}` : 'Habis'}
                  </p>
                </div>
              </button>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => onAddToCart(product)}
                className="mt-4 w-full py-2.5 border border-[#17141A]/25 text-sm text-[#17141A] hover:border-[#B3101F] hover:bg-[#B3101F] hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {product.stock > 0 ? 'Tambah ke Tas' : 'Stok Habis'}
              </button>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
