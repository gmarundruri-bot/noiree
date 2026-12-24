import {collection, doc, increment, serverTimestamp, setDoc} from 'firebase/firestore';
import {auth, db} from './firebase';
import {SEEDED_PRODUCTS_META} from '../types';

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatDateTime(ts: unknown): string {
  if (!ts) return '—';
  let date: Date | null = null;
  if (
    typeof ts === 'object' &&
    ts !== null &&
    'toDate' in ts &&
    typeof (ts as {toDate: () => Date}).toDate === 'function'
  ) {
    date = (ts as {toDate: () => Date}).toDate();
  } else if (ts instanceof Date) {
    date = ts;
  } else if (typeof ts === 'string' || typeof ts === 'number') {
    date = new Date(ts);
  }
  if (!date || Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function makeSafeId(prefix = 'id'): string {
  const bytes = new Uint8Array(9);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}-${rand}`;
}

export function makeOrderCode(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const r = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `NR-${y}${m}${d}-${r}`;
}

export function sanitizeLogMessage(raw: unknown): string {
  const str = raw instanceof Error ? raw.message : String(raw || '');
  return str
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [DISAMARKAN]')
    .replace(/password\s*[:=]\s*\S+/gi, 'password=[DISAMARKAN]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[EMAIL]')
    .slice(0, 290);
}

export function getTodayMetricId(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `daily-${y}${m}${d}`;
}

export async function recordSiteVisitOnce(): Promise<void> {
  const sessionKey = 'noiree_visit_recorded_v3';
  try {
    if (sessionStorage.getItem(sessionKey)) return;
    sessionStorage.setItem(sessionKey, '1');
  } catch {
    return;
  }

  try {
    await setDoc(
      doc(db, 'siteMetrics', 'global'),
      {visits: increment(1), updatedAt: serverTimestamp()},
      {merge: true},
    );
    await setDoc(
      doc(db, 'siteMetrics', getTodayMetricId()),
      {visits: increment(1), updatedAt: serverTimestamp()},
      {merge: true},
    );
  } catch {
    // Jangan ganggu pengunjung jika pencatatan gagal
  }
}

export async function recordStockMovement(params: {
  productId: string;
  productName: string;
  type: 'masuk' | 'keluar' | 'penyesuaian';
  qty: number;
  stockAfter: number;
  note: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  try {
    const id = makeSafeId('stk');
    await setDoc(doc(collection(db, 'stockMovements'), id), {
      id,
      productId: params.productId.slice(0, 128),
      productName: params.productName.slice(0, 120),
      type: params.type,
      qty: Math.max(0, Math.round(params.qty)),
      stockAfter: Math.max(0, Math.round(params.stockAfter)),
      note: params.note.slice(0, 240),
      actorUid: params.actorUid,
      actorName: params.actorName.slice(0, 80),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Abaikan kegagalan sekunder
  }
}

export async function logErrorSafe(params: {
  source: string;
  code: string;
  error: unknown;
  path: string;
}): Promise<void> {
  const safeMessage = sanitizeLogMessage(params.error);
  try {
    const id = makeSafeId('err');
    await setDoc(doc(collection(db, 'errorLogs'), id), {
      source: params.source.slice(0, 80),
      code: params.code.slice(0, 80),
      safeMessage,
      path: params.path.slice(0, 160),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Abaikan kegagalan sekunder
  }

  try {
    await fetch('/api/sanitize-log', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        source: params.source,
        code: params.code,
        message: safeMessage,
        path: params.path,
      }),
    });
  } catch {
    // Abaikan kegagalan sekunder
  }
}

export async function uploadAdminImage(
  file: File,
  purpose: 'product' | 'qris',
): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Format file harus JPG, PNG, atau WebP.');
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Ukuran gambar maksimal 2 MB.');
  }
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Masuk sebagai Admin terlebih dahulu untuk mengunggah gambar.');
  }
  const token = await user.getIdToken();
  const formData = new FormData();
  formData.append('purpose', purpose);
  formData.append('file', file);

  const res = await fetch('/api/uploads', {
    method: 'POST',
    headers: {Authorization: `Bearer ${token}`},
    body: formData,
  });

  const data = (await res.json().catch(() => ({}))) as {url?: string; error?: string};
  if (!res.ok || !data.url) {
    throw new Error(data.error || 'Gagal mengunggah gambar.');
  }
  return data.url;
}

export async function uploadVisitorPaymentProof(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Format bukti bayar harus JPG, PNG, atau WebP.');
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Ukuran gambar maksimal 2 MB.');
  }
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch('/api/public-proof-upload', {
    method: 'POST',
    body: formData,
  });

  const data = (await res.json().catch(() => ({}))) as {url?: string; error?: string};
  if (!res.ok || !data.url) {
    throw new Error(data.error || 'Gagal mengunggah bukti bayar.');
  }
  return data.url;
}

export async function seedInitialCatalogByAdmin(
  actorUid: string,
  actorName: string,
  whatsappLink = '',
): Promise<number> {
  let count = 0;
  for (const item of SEEDED_PRODUCTS_META) {
    await setDoc(doc(db, 'products', item.id), {
      id: item.id,
      name: item.name,
      category: item.category,
      material: item.material,
      colorTone: item.colorTone,
      price: item.price,
      stock: item.stock,
      whatsappLink: whatsappLink.slice(0, 300),
      description: item.description,
      imageUrl: item.imageUrl,
      isActive: true,
      managedByUid: actorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await recordStockMovement({
      productId: item.id,
      productName: item.name,
      type: 'masuk',
      qty: item.stock,
      stockAfter: item.stock,
      note: 'Stok awal koleksi contoh Noiree',
      actorUid,
      actorName,
    });
    count += 1;
  }
  return count;
}

/**
 * Mengubah link WhatsApp (https://wa.me/...) maupun nomor HP biasa (0812...)
 * menjadi URL WhatsApp yang aman (mencegah skema berbahaya seperti javascript:).
 */
export function resolveWhatsappUrl(
  linkOrNumber?: string,
  fallbackNumber?: string,
  message?: string,
): string | null {
  const raw = (linkOrNumber || '').trim();
  if (raw) {
    const candidate = raw.startsWith('wa.me/') || raw.startsWith('api.whatsapp.com/')
      ? `https://${raw}`
      : raw;
    if (/^https?:\/\//i.test(candidate)) {
      try {
        const parsed = new URL(candidate);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          if (message && !parsed.searchParams.has('text')) {
            parsed.searchParams.set('text', message);
          }
          return parsed.toString();
        }
      } catch {
        // lanjut cek sebagai nomor HP
      }
    }
    let digits = raw.replace(/\D/g, '');
    if (digits.length >= 8) {
      if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
      return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
    }
  }

  const fb = (fallbackNumber || '').trim();
  if (fb) {
    let digits = fb.replace(/\D/g, '');
    if (digits.length >= 8) {
      if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
      return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
    }
  }

  return null;
}

export interface SavedOrderRef {
  id: string;
  orderCode: string;
  createdAtMs: number;
}

const ORDERS_STORAGE_KEY = 'noiree_visitor_orders_v1';

export function getSavedVisitorOrders(): SavedOrderRef[] {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedOrderRef[];
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

export function saveVisitorOrderRef(id: string, orderCode: string): void {
  try {
    const current = getSavedVisitorOrders().filter((item) => item.id !== id);
    const next = [{id, orderCode, createdAtMs: Date.now()}, ...current].slice(0, 20);
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
}
