# Haber analizi test setleri

## Bağımsız set (`independent.json`)

İlk sette olmayan 5 şirketten 20 haber: Microsoft, Disney, Walmart, General Motors, UnitedHealth. Prompt sürümleri v1-v3 bittikten sonra, 28 Aralık 2026'da oluşturuldu.

- Son 14 günün haberlerinden rastgele seçildi (`npm run make:set`, tohum 20261228). Seçim ekrana yazılmadı. Promptları yazan Claude yalnızca ilk haberin başlığını, ekranı denerken gördü. Promptlar o sırada bitmişti.
- Taslak yok. İnsan, etiketleri modelin veya Claude'un görüşünü görmeden veriyor.
- 20 haberin hepsi 28 Aralık 2026'da tek kişi tarafından etiketlendi. Sonuç: [results-bagimsiz/README.md](results-bagimsiz/README.md)
- Etiketler tamamlanmadan ölçüm çalışmaz: `npm run eval -- v3 3 bagimsiz`

## İlk set (`dataset.json`)

8 şirketten 40 gerçek haber (Finnhub, Aralık 2026). Zor örnekler bilerek seçildi, bu yüzden dağılım günlük haber akışını temsil etmez.

Her haberde iki etiket var:

- `draft`: Claude'un taslağı ve gerekçesi. Ölçümde kullanılmaz.
- `label`: İnsan tarafından onaylanan etiket. Doğruluk yalnızca buna göre hesaplanır.

Etiketleme ekranı: `npm run dev` ile açılan uygulamada `/etiket` (yalnızca geliştirme ortamında).

Onay sonucu (27 Aralık 2026): 40 etiketin 38'inde taslak aynen kabul edildi, 2'si değiştirildi. Onaylayan kişi taslağı gördüğü için bu uyum bağımsız iki kişinin uyumu sayılmaz.

## Kurallar

Yalnızca başlık ve özete bak, dışarıdan bildiğini ekleme.

### İlgi

| Etiket | Ne zaman |
|---|---|
| Doğrudan | Şirket haberin konularından biri |
| Dolaylı | Haber başka bir şey hakkında, ama şirketi anıyor ya da işini etkileyen bir olayı veya sektörü anlatıyor |
| İlgisi yok | Şirketle bağ yok, isim benzerliği var, yalnızca şirketin de içinde olduğu bir grubun adı geçiyor (ör. "Magnificent Seven") ya da şirket yalnızca görüş kaynağı veya etkinlik adı olarak geçiyor |

### Etki

| Etiket | Ne zaman |
|---|---|
| Olumlu | Gelir, ürün, sözleşme, düzenleme veya beklenti açısından şirketin lehine |
| Olumsuz | Aynı açılardan şirketin aleyhine |
| Nötr | Etki yok, belirsiz ya da olumlu ve olumsuz yanlar dengeli |

- Hisse fiyatının hareketine değil, haberdeki olaya bak.
- Analist not artırırsa olumlu, indirirse olumsuz. Yeni gerekçe olmadan aynı notu yinelerse nötr.
- İlgisi yoksa etki her zaman nötr.
