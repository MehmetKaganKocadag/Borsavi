# Prompt sürümlerinin karşılaştırması

Bu dosyayı `npm run eval` üretir, elle düzenleme.

Doğruluk, insan onaylı etiketlere göre ortalama; parantez içinde en düşük ve en yüksek çalıştırma.
Haberler promptlar bittikten sonra rastgele seçildi ve insan tarafından taslaksız etiketlendi. 20 haber var, yani 1 haber 5 puan eder.

Karşılaştırma için, iki etiketi birden doğru bilmede en basit yöntem: %50 (hepsine none/neutral demek).

| Sürüm | Grup | İlgi | Etki | İkisi birden |
|---|---|---|---|---|
| v1 | Bağımsız | %87 (85-90) | %70 (70-70) | %60 (60-60) |
| v2 | Bağımsız | %82 (80-85) | %73 (70-75) | %60 (55-65) |
| v3 | Bağımsız | %80 (75-85) | %82 (75-85) | %67 (65-70) |

| Sürüm | Model | Tarih | Tekrar | Her tekrarda aynı yanıt |
|---|---|---|---|---|
| v1 | gemini-3.5-flash-lite | 2026-12-28 | 3 | %90 |
| v2 | gemini-3.5-flash-lite | 2026-12-28 | 3 | %90 |
| v3 | gemini-3.5-flash-lite | 2026-12-28 | 3 | %80 |
