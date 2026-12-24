import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {fileURLToPath} from 'url';
import dotenv from 'dotenv';
import express from 'express';
import type {NextFunction, Request, Response} from 'express';
import {createRemoteJWKSet, jwtVerify} from 'jose';
import multer from 'multer';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const distPath = path.resolve(__dirname, 'dist');
const hasBuiltDist = fs.existsSync(path.join(distPath, 'index.html'));
const isProd =
  process.env.NODE_ENV === 'production' ||
  (hasBuiltDist && process.env.NODE_ENV !== 'development');

// Baca projectId Firebase dari firebase-applet-config.json
let firebaseProjectId = process.env.FIREBASE_PROJECT_ID || '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
    firebaseProjectId = parsed.projectId || firebaseProjectId;
  }
} catch {
  // Jika belum ada konfigurasi, unggahan terautentikasi akan menolak dengan aman
}

const JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
);

interface AuthedRequest extends Request {
  authUid?: string;
}

const SENSITIVE_KEYS = /password|passwd|secret|token|authorization|apikey|api_key|credential|cookie/i;

function sanitizeValue(value: unknown): unknown {
  if (typeof value === 'string') {
    return value
      .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[EMAIL]')
      .slice(0, 300);
  }
  if (Array.isArray(value)) {
    return value.slice(0, 10).map(sanitizeValue);
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = SENSITIVE_KEYS.test(k) ? '[REDACTED]' : sanitizeValue(v);
    }
    return out;
  }
  return value;
}

async function requireFirebaseAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({error: 'Autentikasi pengelola diperlukan.'});
      return;
    }
    if (!firebaseProjectId) {
      res.status(503).json({error: 'Konfigurasi autentikasi server belum siap.'});
      return;
    }
    const token = authHeader.slice(7).trim();
    if (!token || token.length > 4096) {
      res.status(401).json({error: 'Token tidak valid.'});
      return;
    }
    const {payload} = await jwtVerify(token, JWKS, {
      issuer: `https://securetoken.google.com/${firebaseProjectId}`,
      audience: firebaseProjectId,
    });
    if (!payload.sub || typeof payload.sub !== 'string') {
      res.status(401).json({error: 'Identitas pengelola tidak valid.'});
      return;
    }
    req.authUid = payload.sub;
    next();
  } catch {
    res.status(401).json({error: 'Sesi pengelola tidak valid atau sudah berakhir.'});
  }
}

// Rate limit sederhana in-memory khusus unggah bukti bayar publik (tanpa login)
const proofUploadHits = new Map<string, {count: number; resetAt: number}>();
function rateLimitPublicProof(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const entry = proofUploadHits.get(key);
  if (!entry || entry.resetAt < now) {
    proofUploadHits.set(key, {count: 1, resetAt: now + 15 * 60 * 1000});
    next();
    return;
  }
  if (entry.count >= 20) {
    res.status(429).json({error: 'Terlalu banyak unggahan bukti bayar. Coba lagi beberapa menit.'});
    return;
  }
  entry.count += 1;
  next();
}

// Validasi magic bytes gambar agar file berbahaya yang diganti ekstensi tertolak
function detectImageExtension(buffer: Buffer): {ext: 'jpg' | 'png' | 'webp'; mime: string} | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return {ext: 'jpg', mime: 'image/jpeg'};
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return {ext: 'png', mime: 'image/png'};
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return {ext: 'webp', mime: 'image/webp'};
  }
  return null;
}

let uploadsDir = path.resolve(__dirname, 'uploads');
try {
  fs.mkdirSync(uploadsDir, {recursive: true});
} catch {
  uploadsDir = path.join(os.tmpdir(), 'noiree-uploads');
  fs.mkdirSync(uploadsDir, {recursive: true});
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {fileSize: 2 * 1024 * 1024, files: 1},
});

const ADMIN_PURPOSES = new Set(['product', 'qris']);

function saveValidatedImage(
  file: Express.Multer.File | undefined,
  purpose: 'product' | 'qris' | 'payment-proof',
  res: Response,
) {
  if (!file || !file.buffer) {
    res.status(400).json({error: 'Silakan pilih file gambar terlebih dahulu.'});
    return;
  }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
    res.status(400).json({error: 'Format gambar harus JPG, PNG, atau WebP.'});
    return;
  }
  const detected = detectImageExtension(file.buffer);
  if (!detected) {
    res.status(400).json({error: 'Isi file bukan gambar JPG, PNG, atau WebP yang valid.'});
    return;
  }
  const safeName = `${purpose}-${crypto.randomUUID()}.${detected.ext}`;
  const fullPath = path.join(uploadsDir, safeName);
  fs.writeFileSync(fullPath, file.buffer, {flag: 'wx'});
  res.status(201).json({
    url: `/api/uploads/${safeName}`,
    mimeType: detected.mime,
    size: file.size,
  });
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({limit: '1mb'}));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ok: true, service: 'noiree-api'});
});

// Unggah gambar produk & QRIS (khusus pengelola login)
app.post('/api/uploads', requireFirebaseAuth, upload.single('file'), (req: AuthedRequest, res: Response) => {
  try {
    const purpose = String(req.body?.purpose || 'product');
    if (!ADMIN_PURPOSES.has(purpose)) {
      res.status(400).json({error: 'Jenis unggahan pengelola tidak valid.'});
      return;
    }
    saveValidatedImage(req.file, purpose as 'product' | 'qris', res);
  } catch {
    res.status(500).json({error: 'Gagal menyimpan gambar di server.'});
  }
});

// Unggah bukti bayar QRIS untuk pengunjung (tanpa login, tervalidasi ketat + rate limit)
app.post('/api/public-proof-upload', rateLimitPublicProof, upload.single('file'), (req: Request, res: Response) => {
  try {
    saveValidatedImage(req.file, 'payment-proof', res);
  } catch {
    res.status(500).json({error: 'Gagal mengunggah bukti pembayaran.'});
  }
});

// Sajikan gambar unggahan secara aman
app.get('/api/uploads/:filename', (req: Request, res: Response) => {
  const filename = String(req.params.filename || '');
  if (!/^(product|qris|payment-proof)-[a-f0-9-]{36}\.(jpg|png|webp)$/.test(filename)) {
    res.status(400).json({error: 'Nama file tidak valid.'});
    return;
  }
  const fullPath = path.resolve(uploadsDir, filename);
  if (!fullPath.startsWith(uploadsDir + path.sep) || !fs.existsSync(fullPath)) {
    res.status(404).json({error: 'Gambar tidak ditemukan.'});
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(fullPath);
});

// Pencatat log bug tersaring untuk pemantauan server
app.post('/api/sanitize-log', (req: Request, res: Response) => {
  const safePayload = sanitizeValue({
    source: req.body?.source || 'client',
    code: req.body?.code || 'unknown',
    message: req.body?.message || '',
    path: req.body?.path || '',
  });
  console.error('[Noiree BugLog]', JSON.stringify(safePayload));
  res.json({ok: true});
});

app.use((err: Error, _req: Request, res: Response, next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({error: 'Ukuran gambar maksimal 2 MB.'});
      return;
    }
    res.status(400).json({error: 'Berkas unggahan tidak memenuhi batas server.'});
    return;
  }
  next(err);
});

async function startServer() {
  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server Noiree berjalan di port ${PORT}`);
  });
}

startServer();
