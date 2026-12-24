export type ProductCategory =
  | 'Jacquard'
  | 'Beludru'
  | 'Sutra Twill'
  | 'Pita & Klasik'
  | 'Edisi Terbatas';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Jacquard',
  'Beludru',
  'Sutra Twill',
  'Pita & Klasik',
  'Edisi Terbatas',
];

export type OrderStatus =
  | 'menunggu_bayar'
  | 'menunggu_verifikasi'
  | 'diproses'
  | 'dikirim'
  | 'selesai'
  | 'dibatalkan';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  menunggu_bayar: 'Menunggu Pembayaran QRIS',
  menunggu_verifikasi: 'Menunggu Verifikasi Admin',
  diproses: 'Sedang Diproses',
  dikirim: 'Dalam Pengiriman',
  selesai: 'Selesai',
  dibatalkan: 'Dibatalkan',
};

export const ORDER_STATUS_COLOR: Record<OrderStatus, string> = {
  menunggu_bayar: 'text-[#B3101F]',
  menunggu_verifikasi: 'text-[#3B1F3F]',
  diproses: 'text-[#17141A]',
  dikirim: 'text-[#17141A]',
  selesai: 'text-[#2D5037]',
  dibatalkan: 'text-[#8E8A93]',
};

export interface StoreSettings {
  storeName: string;
  whatsappLink?: string;
  whatsappNumber?: string;
  qrisImageUrl: string;
  qrisMerchantName?: string;
  paymentNote?: string;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  material: string;
  colorTone?: string;
  price: number;
  stock: number;
  whatsappLink?: string;
  whatsappNumber?: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
  managedByUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  type: 'masuk' | 'keluar' | 'penyesuaian';
  qty: number;
  stockAfter: number;
  note: string;
  actorUid: string;
  actorName: string;
  createdAt?: unknown;
}

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  imageUrl: string;
  qty: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  priceSnapshot: number;
  qty: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  orderCode: string;
  buyerName: string;
  buyerPhone: string;
  shippingAddress: string;
  notes?: string;
  adminNote?: string;
  itemsSummary?: string;
  subtotal: number;
  totalAmount: number;
  paymentProofUrl?: string;
  status: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ErrorLog {
  id: string;
  source: string;
  code: string;
  safeMessage: string;
  path: string;
  createdAt?: unknown;
}

export type AppRoute =
  | {page: 'home'}
  | {page: 'catalog'; category?: ProductCategory | 'Semua'; search?: string}
  | {page: 'product'; productId: string}
  | {page: 'cart'}
  | {page: 'track-order'; orderId?: string}
  | {page: 'manage-access'}
  | {page: 'admin'}
  | {page: 'privacy'}
  | {page: 'terms'};

export const ADMIN_OWNER_EMAIL = 'gmarundruri@gmail.com';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'Noiree',
  whatsappLink: '',
  whatsappNumber: '',
  qrisImageUrl: '',
  qrisMerchantName: 'Noiree Atelier',
  paymentNote: 'Pindai kode QRIS di atas sesuai total belanja Anda, lalu konfirmasi atau unggah bukti bayar.',
};

export const SEEDED_PRODUCTS_META = [
  {
    id: 'noiree-damask-obsidian',
    name: 'Nocturne Damask Obsidian',
    category: 'Jacquard' as ProductCategory,
    material: '100% Sutra Jacquard Tenun',
    colorTone: 'Hitam Obsidian',
    price: 385000,
    stock: 12,
    imageUrl: '/src/assets/images/tie_obsidian_damask_1797937962240.jpg',
    description:
      'Dasi sutra jacquard berwarna hitam obsidian dengan motif botani gotik senada yang hanya terlihat halus saat terkena cahaya miring. Dijahit tangan dengan pelapis wol ringan agar simpul jatuh kokoh dan rapi sepanjang malam.',
  },
  {
    id: 'noiree-plum-velvet',
    name: 'Vesper Beludru Plum',
    category: 'Beludru' as ProductCategory,
    material: 'Beludru Sutra Halus',
    colorTone: 'Plum Gelap',
    price: 445000,
    stock: 8,
    imageUrl: '/src/assets/images/tie_plum_velvet_1797937963203.jpg',
    description:
      'Potongan beludru sutra berwarna plum gelap khas Noiree yang lembut dan hangat. Dirancang untuk jamuan malam, resepsi, atau dipadukan dengan jas wol arang dan kemeja putih berkerah tegas.',
  },
  {
    id: 'noiree-crimson-lining',
    name: 'Cinder Twill Lapisan Merah',
    category: 'Sutra Twill' as ProductCategory,
    material: 'Sutra Twill Matte',
    colorTone: 'Hitam Matte · Merah',
    price: 365000,
    stock: 15,
    imageUrl: '/src/assets/images/tie_crimson_lining_1797937963488.jpg',
    description:
      'Tampak tenang dan minimalis dari luar dengan tenunan sutra twill hitam pekat, lalu menyimpan lapisan dalam berwarna merah tua di ujung bilah. Jahitan bar-tack dikerjakan satu per satu secara manual.',
  },
  {
    id: 'noiree-nocturne-stripe',
    name: 'Mourning Pinstripe Perak',
    category: 'Pita & Klasik' as ProductCategory,
    material: 'Sutra Campur Benang Perak',
    colorTone: 'Abu Pewter · Hitam',
    price: 345000,
    stock: 10,
    imageUrl: '/src/assets/images/tie_nocturne_stripe_1797937965485.jpg',
    description:
      'Motif garis halus vertikal memadukan hitam matte dan abu-abu pewter berkilau lembut. Cocok dikenakan dari acara formal siang hari hingga pertemuan malam tanpa terasa berlebihan.',
  },
];
