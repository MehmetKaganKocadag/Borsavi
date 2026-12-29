# Borsavi

ABD hisselerini haberleri ve resmi SEC bildirimleriyle takip eden, yapay zeka destekli web uygulaması. İstanbul Üniversitesi-Cerrahpaşa, Prompt Engineering dersi dönem projesi.

> Bilgilendirme amaçlıdır, yatırım tavsiyesi değildir.

## Durum

- [x] Takip listesi, fiyat, haber ve SEC bildirimleri
- [x] Haber sınıflandırma ve özetleme (Gemini)
- [x] Soru-cevap (tool calling)
- [x] Test seti ve etiketlerin onayı (`tests/news`)
- [x] Prompt sürümleri (haber v1-v3, soru-cevap v1-v6) ve test sonuçları (`docs/prompt-gelistirme.md`)
- [x] Bağımsız haber setinin etiketlenmesi ve ölçümü
- [x] Proje raporu: [PDF](docs/proje-raporu.pdf), [Word](docs/proje-raporu.docx)

## Kurulum

Node.js 26 LTS gerekir.

```
npm install
```

`.env.example` dosyasını `.env` adıyla kopyalayıp anahtarları gir, ardından:

```
npm run check:api
npm run dev
```

`check:api` her servise gerçek bir istek atar ve hangisinin çalıştığını gösterir.

Windows'ta `.env` hazır olduktan sonra `borsavi-baslat.bat` dosyasına çift tıklamak yeterlidir: paketler eksikse kurar, uygulamayı başlatır ve http://localhost:3000 adresini tarayıcıda açar.

## Testler

| Komut | Ne yapar |
|---|---|
| `npm run eval -- v3` | Haber analizi promptunu 40 etiketli haberde ölçer |
| `npm run eval -- v3 3 bagimsiz` | Aynı promptu rastgele seçilmiş 20 haberlik bağımsız sette ölçer |
| `npm run eval:chat -- v6` | Soru-cevap promptunu 24 senaryoda ölçer |
| `npm run try:news -- TSLA` | Haber analizini canlı haberlerde gösterir |

Gemini'nin ücretsiz sınırı dakikada 15, günde 500 istek. Soru-cevap ölçümünün tamamı yaklaşık 80 istek harcar ve birkaç dakika sürer. Aynı sınırı uygulama da kullandığı için sunum günü ölçüm çalıştırma. Tek bir bölüm için: `npm run eval:chat -- v6 2 gercek`. Sonuçlar ve sürüm geçmişi: [docs/prompt-gelistirme.md](docs/prompt-gelistirme.md)

## Kaynaklar

| Servis | Kullanım |
|---|---|
| Gemini API | Dil modeli |
| Finnhub | Fiyat, temel oranlar, şirket haberleri |
| SEC EDGAR | Resmi şirket bildirimleri |
