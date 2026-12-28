# Prompt sürümlerinin karşılaştırması

Bu dosyayı `npm run eval` üretir, elle düzenleme.

Doğruluk, insan onaylı etiketlere göre ortalama; parantez içinde en düşük ve en yüksek çalıştırma.
Promptlar yalnızca Geliştirme grubundaki (AAPL, NVDA, PFE, NKE) hatalara bakılarak yazılır. Test grubu tam bağımsız değildir: haberleri seçen ve promptları yazan aynı kişi, yani Claude. Ayrıntısı docs/prompt-gelistirme.md dosyasında. Her grupta 20 haber var, yani 1 haber 5 puan eder.

| Sürüm | Grup | İlgi | Etki | İkisi birden |
|---|---|---|---|---|
| v1 | Geliştirme | %93 (90-95) | %87 (85-90) | %80 (80-80) |
| v1 | Test | %68 (65-70) | %75 (75-75) | %45 (45-45) |
| v2 | Geliştirme | %98 (95-100) | %85 (85-85) | %83 (80-85) |
| v2 | Test | %83 (80-85) | %85 (80-90) | %75 (70-80) |
| v3 | Geliştirme | %93 (90-95) | %93 (90-95) | %87 (85-90) |
| v3 | Test | %90 (85-95) | %87 (85-90) | %77 (70-85) |

| Sürüm | Model | Tarih | Tekrar | Her tekrarda aynı yanıt |
|---|---|---|---|---|
| v1 | gemini-3.5-flash-lite | 2026-12-27 | 3 | %90 |
| v2 | gemini-3.5-flash-lite | 2026-12-27 | 3 | %80 |
| v3 | gemini-3.5-flash-lite | 2026-12-27 | 3 | %80 |
