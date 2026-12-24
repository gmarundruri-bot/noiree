export function PrivacyPolicyPage() {
  return (
    <main className="max-w-[780px] mx-auto px-5 md:px-8 py-14 md:py-20 space-y-6">
      <div className="pb-6 border-b border-[#8E8A93]/25">
        <p className="text-sm text-[#8E8A93] mb-1">Dokumen Hukum</p>
        <h1 className="font-display text-4xl md:text-5xl text-[#17141A]">Kebijakan Privasi</h1>
        <p className="text-sm text-[#8E8A93] mt-2">Berlaku untuk seluruh pengunjung situs Noiree.</p>
      </div>

      <section className="space-y-3 text-[16px] text-[#17141A]/85 leading-relaxed">
        <h2 className="font-display text-2xl text-[#3B1F3F]">1. Belanja Tanpa Akun</h2>
        <p>
          Pengunjung dapat menjelajahi katalog dan membeli produk tanpa membuat akun. Kami hanya meminta nama penerima, nomor WhatsApp, alamat pengiriman, dan bukti pembayaran saat Anda membuat pesanan agar pengiriman dapat diproses oleh Admin.
        </p>
      </section>

      <section className="space-y-3 text-[16px] text-[#17141A]/85 leading-relaxed">
        <h2 className="font-display text-2xl text-[#3B1F3F]">2. Statistik Kunjungan & Log Sistem</h2>
        <p>
          Noiree menghitung jumlah pembukaan website secara anonim untuk kebutuhan pengawasan Admin tunggal. Log sistem otomatis menyaring data sensitif sehingga tidak pernah menyimpan kata sandi, token, maupun alamat email pribadi.
        </p>
      </section>

      <section className="space-y-3 text-[16px] text-[#17141A]/85 leading-relaxed">
        <h2 className="font-display text-2xl text-[#3B1F3F]">3. Akses Data Pengelola</h2>
        <p>
          Seluruh pengaturan toko, produk, kode QRIS, link WhatsApp, dan daftar pesanan hanya dapat dikelola oleh satu Admin tunggal Noiree. Pengunjung hanya dapat melihat detail pesanannya sendiri menggunakan ID pelacakan unik yang dibuat saat checkout.
        </p>
      </section>
    </main>
  );
}

export function TermsPage() {
  return (
    <main className="max-w-[780px] mx-auto px-5 md:px-8 py-14 md:py-20 space-y-6">
      <div className="pb-6 border-b border-[#8E8A93]/25">
        <p className="text-sm text-[#8E8A93] mb-1">Dokumen Hukum</p>
        <h1 className="font-display text-4xl md:text-5xl text-[#17141A]">Syarat & Ketentuan</h1>
        <p className="text-sm text-[#8E8A93] mt-2">Ketentuan penggunaan toko Noiree.</p>
      </div>

      <section className="space-y-3 text-[16px] text-[#17141A]/85 leading-relaxed">
        <h2 className="font-display text-2xl text-[#3B1F3F]">1. Pembayaran Digital QRIS</h2>
        <p>
          Seluruh pembayaran dilakukan secara digital melalui kode QRIS milik Admin Noiree yang ditampilkan langsung di website dan pada halaman pembayaran pesanan. Pembeli dapat mengunggah bukti pembayaran (JPG, PNG, atau WebP, maks 2 MB) dan pesanan diproses setelah dana diverifikasi Admin.
        </p>
      </section>

      <section className="space-y-3 text-[16px] text-[#17141A]/85 leading-relaxed">
        <h2 className="font-display text-2xl text-[#3B1F3F]">2. Komunikasi via WhatsApp</h2>
        <p>
          Link WhatsApp Admin ditampilkan secara terbuka di Beranda, halaman detail produk, halaman Lacak Pesanan, dan Footer agar pengunjung dapat menanyakan stok, bahan, atau konfirmasi pembayaran secara langsung.
        </p>
      </section>

      <section className="space-y-3 text-[16px] text-[#17141A]/85 leading-relaxed">
        <h2 className="font-display text-2xl text-[#3B1F3F]">3. Pengelolaan Toko Tunggal</h2>
        <p>
          Situs ini hanya memiliki satu Admin tunggal yang dikunci secara permanen pada sistem. Pengunjung tidak perlu login atau mendaftar untuk melihat produk, menghubungi Admin, maupun bertransaksi.
        </p>
      </section>
    </main>
  );
}
