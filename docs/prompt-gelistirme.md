# Prompt geliştirme günlüğü

## Haber analizi

Promptlar `src/prompts/news-analysis/` altında. Denemek için: `npm run try:news -- TSLA v1`

### v1 (26 Aralık 2026)

**Teknikler:** Role Prompting, zero-shot, Structured Output
**Model:** `gemini-3.5-flash-lite`

AAPL ve TSLA için 24 gerçek haberle yapılan ilk denemede gözle görülen sorunlar:

| Sorun | Örnek |
|---|---|
| Terim hatası | "Full Self-Driving", "Tam Otoyol Sürüşü" diye çevrildi |
| Gerekçe kararı açıklamıyor, haberi tekrarlıyor | "Haber doğrudan Tesla'nın ... piyasaya sürülmesini konu almaktadır" |
| İki karşıt görüşlü haber olumlu sayıldı | Apple'ın yapay zekası: Josh Brown olumlu, Mark Gurman olumsuz |
| Sonuç çalıştırmadan çalıştırmaya değişiyor | Aynı TSLA haberlerinde terim hatası ikinci denemede çıkmadı, Musk'ın serveti haberinin ilgisi "dolaylı"dan "doğrudan"a döndü |

Sonuç değiştiği için sürümler tek denemeyle değil, aynı test seti üzerinde birden çok çalıştırmayla karşılaştırılmalı.

Test setindeki ölçümde "direct" ile "indirect" ayrımı ve soruşturma, kısıtlama gibi olayların "nötr" sayılması öne çıktı.

### v2 (27 Aralık 2026)

**Eklenen:** İlgi ve etki için yazılı ölçütler, gerekçe ve terim kuralları. Hâlâ örnek yok.

Ölçütler [etiketleme kurallarıyla](../tests/news/README.md) uyumlu. En büyük sıçrama bu sürümde: test grubunda iki etiketin birden doğru olma oranı %45'ten %75'e çıktı.

### v3 (27 Aralık 2026, uygulamadaki sürüm)

**Eklenen:** Few-shot. Uydurma şirketlerle 5 örnek.

v2'nin geliştirme grubundaki hatalarına göre yazıldı. Sonuç %77, yani v2'den yalnızca 2 puan fazla. Tekrarların aralıkları iç içe (v2 70-80, v3 70-85), bu yüzden örneklerin katkısı kanıtlanmış sayılmaz. v3, geliştirme grubunda da en iyi sonucu verdiği için seçildi.

Kalan geliştirme hataları: Megaspeed haberini "indirect" sayması, gelir artışı ile hisse düşüşünü birlikte veren haberi "olumlu" sayması, Nike'ın kâr sürprizini "nötr" sayması.

Canlı AAPL ve TSLA haberlerinde görülen, etiket oranlarına yansımayan kusurlar:

- Yasaklanan "Haber ... ele almaktadır" kalıbı gerekçelerde hâlâ çıkıyor.
- "The Calculator Company" haberinde metinde adı geçmeyen Texas Instruments'ı yazdı. Yani yalnızca verilen bilgiyi kullanma kuralına her zaman uymuyor.
- Aynı "Magnificent Seven" fon haberi TSLA için "none", AAPL için "indirect" çıktı.

### Sonuçlar

İki etiketin birden doğru olma oranı, 3 tekrarın ortalaması:

| Sürüm | İlk set, geliştirme | İlk set, test | Bağımsız set |
|---|---|---|---|
| v1 | %80 | %45 | %60 |
| v2 | %83 | %75 | %60 |
| v3 | %87 | %77 | **%67** |

Ayrıntılı tablolar: [ilk set](../tests/news/results/README.md), [bağımsız set](../tests/news/results-bagimsiz/README.md)

### Bağımsız ölçüm (28 Aralık 2026)

Promptlar bittikten sonra rastgele seçilen 20 haber, taslaksız etiketlendi. Sonuç görüldükten sonra ne prompt ne etiketler değiştirildi.

- **Asıl sonuç: v3 %67.** Her habere "ilgisi yok, nötr" demek %50 alırdı, yani model bunu geçiyor ama farkı 20 haberde kesin sayılmaz.
- **İlk setteki %77 iyimserdi.** O sette promptu yazan haberleri önceden okumuştu.
- **v2'nin sıçraması tekrarlanmadı.** İlk sette v1'den 30 puan iyiydi, burada aynı sonucu aldı.
- **v3'ün üstünlüğü kanıtlanmış değil.** 7 puan, 20 haberde yaklaşık 1 haber demek. v3 etkiyi daha iyi buldu (%82, v1 %70), v1 ise ilgiyi (%87, v3 %80).
- **v3 hiçbir haberde olumlu ile olumsuzu karıştırmadı.** Hataları komşu seçenekler arasında: nötr yerine olumlu, dolaylı yerine ilgisiz gibi. v1 bir haberde zıt etki verdi.

v3'ün tekrarların hepsinde etiketten ayrıldığı 5 haber:

| Haber | İnsan | v3 |
|---|---|---|
| Büyük teknoloji şirketlerinin hisse geri alımları azaldı (MSFT) | doğrudan, olumsuz | doğrudan, nötr |
| Çinli araçlara karşı koruma yasası (GM) | doğrudan, nötr | doğrudan, olumlu |
| Sinema harcamaları güçlü (DIS) | dolaylı, olumlu | ilgisi yok, nötr |
| Yapay zeka güvenlik forumu (MSFT) | ilgisi yok, nötr | dolaylı, nötr |
| Toys "R" Us geri dönüyor (WMT) | ilgisi yok, nötr | dolaylı, nötr |

Bunların bir kısmı yoruma açık. İki kişi aynı haberleri ayrı ayrı etiketleseydi ne kadar anlaşırlardı, ölçülmedi. Modelden beklenebilecek en yüksek oran da bu yüzden bilinmiyor.

### Sınırlılıklar

- **Test grubu tam bağımsız değil.** 40 haberi seçen, kuralları ve promptları yazan aynı: Claude. Test grubundaki hatalara bakılmadı, ama haberler önceden okunmuştu. v2'deki "yöneticinin kişisel haberi" ölçütü ve v3'teki şehir bütçesi örneği, test grubundaki haberlere benziyor. Test oranları bu yüzden olduğundan yüksek olabilir. Nitekim bağımsız sette v3 %77 yerine %67 aldı.
- **Set küçük.** Grup başına 20 haber var, 1 haber 5 puan eder.
- **İlk set zor.** Tuzak örnekler bilerek seçildi, oranlar günlük kullanımı temsil etmez. Bağımsız set rastgele seçildi, ama yalnızca 5 şirketten 20 haber içeriyor.
- **Etiketleri tek kişi verdi.**
- **Metin kısa.** Model haberin tamamını değil, başlığını ve Finnhub'ın en fazla yaklaşık 500 karakterlik özetini görüyor.
- **Özet ve gerekçenin kalitesi ölçülmedi.** Oranlar yalnızca ilgi ve etki etiketlerine ait.

### Model seçimi

26 Aralık 2026'da ücretsiz katmanda aynı kısa istekle tek ölçüm:

| Model | Sonuç |
|---|---|
| `gemini-3.5-flash-lite` | 1,3 sn |
| `gemini-3.1-flash-lite` | 3,8 sn |
| `gemini-3.8-flash` | 503, yoğunluk |
| `gemini-helium` | 50 sn içinde yanıt yok |
| `gemini-4-hydrogen` | 50 sn içinde yanıt yok |

## Soru-cevap

Promptlar `src/prompts/stock-chat/` altında, araç tanımları aynı klasördeki `tools.ts` dosyasında.

**Teknikler:** Role Prompting, Tool Calling, yazılı kurallar
**Model:** `gemini-3.5-flash-lite`

Model altı araç çağırabiliyor: fiyat, şirket profili, finansal oranlar, dönemsel getiri (v5 ile eklendi), haberler, SEC bildirimleri. Soru geldiğinde model hangi aracı hangi hisse için çağıracağına kendisi karar veriyor, uygulama veriyi çekip geri veriyor, model yanıtı bu veriden yazıyor.

### Nasıl ölçülüyor

24 senaryo, her sürümde 2 tekrar: [tests/chat/scenarios.ts](../tests/chat/scenarios.ts). Üç gruba ayrılıyor:

- **temel (12):** v1-v4 bunlarla geliştirildi.
- **gerçek (6):** Uygulamayı kullanırken v4'ün takıldığı sorular, yazıldıkları gibi.
- **kontrol (6):** v5 yazılmadan önce eklendi. Prompt bunlara bakılarak değiştirilmiyor.

 Kaynaklar sabit bir kopyadan okunuyor ki sonuç piyasaya göre değişmesin. Puanı insan değil kod veriyor: doğru araç çağrıldı mı, her sayının kaynağı var mı, yasak ifade geçiyor mu.

Tablo: [tests/chat/results/README.md](../tests/chat/results/README.md)

### Sürümler (27 Aralık 2026)

| Sürüm | Eklenen | Neden |
|---|---|---|
| v1 | Rol, "araçları kullan", "tavsiye verme" | Başlangıç noktası |
| v2 | Bilgi kaynağı, sınırlar, güvenlik ve biçim kuralları | Yanıtlarda `**` işaretleri vardı; "Apple 2018'den beri iPhone adedini açıklamıyor" gibi bilgiler ezberden geliyordu |
| v3 | Aracı çağırmadan "yok" dememe, sınırlardan yalnızca gerektiğinde söz etme | Microsoft verisini çağırmadan "elimde yok" dedi; F/K yanıtının sonuna alakasız ret cümlesi ekledi |
| v4 | Hazır kavram tanımları, sorulmamış teklifleri yasaklama | F/K oranını tersten açıkladı |
| v5 | Soru türüne göre ne yapılacağı, dar konu dışı kuralı, dönemsel getiri aracı, 15 soruluk sohbet geçmişi | "Borsanın son 3 aydaki hareketi" sorusunu konu dışı diye reddetti |
| v6 | "Alayım mı" sorusunda önce araç çağırma, araçsız sayı yazmama, ilgili haberi seçme | v5 bir yanıtta araç çağırmadan uydurma sayılar yazdı |

v4, v3'ten bir eksik aldı (23/24): bir yanıtta Apple yerine tanımdaki örnek sayıyı (F/K 20) kullandı. Yanıt yanlış değil, ama daha az açıklayıcı. Yine de v4 seçildi, çünkü tersten açıklama yanıltıcı bir hataydı. v4 ile canlı denemede Apple ve Nvidia için açıklama doğru çıktı.

### v4'ten v6'ya: gerçek kullanımda çıkan sorun

v4 temel senaryolarda 23/24 aldı, ama uygulama gerçekten kullanılınca basit soruları reddetti. Üç neden bulundu:

1. **Fazla katı kural.** "Şirketler ve borsa dışındaki konularda yardımcı olma" kuralını model borsa sorularına da uyguladı.
2. **Kısa sohbet geçmişi.** Modele son 5 soru gidiyordu. Kullanıcı daha önceki bir habere gönderme yapınca model onu göremedi. Aynı sohbet üçer kez denendi: haber geçmişte yokken 3/3 ret, varken 3/3 doğru yanıt.
3. **Eksik araç.** Geçmiş getiri verisi yoktu. Model bunu söylemek yerine soruyu konu dışı saydı.

| Grup | v4 | v5 | v6 |
|---|---|---|---|
| temel | 23/24 | 22/24 | 24/24 |
| gerçek | 2/12 | 10/12 | 10/12 |
| kontrol | 4/12 | ölçülmedi | **12/12** |

v4 dönemsel getiri aracına sahip olmadığı için gerçek ve kontrol gruplarında 4'er yanıtı zaten geçemezdi. Yani fark yalnızca prompttan değil, araçtan da geliyor.

v6'nın gerçek grubunda kaybettiği 2 puan "haberi-acikla" senaryosundan. Haberi doğru ve somut anlatıyor, ama atlaması istenen fon haberini de sona ekliyor. v4 ve v5 de aynı hatayı yaptı.

v5'in puanı v4'e yakın olsa da daha ağır bir hata yaptı: "Apple almalı mıyım?" sorusuna araç çağırmadan F/K 35,46 gibi uydurma sayılarla yanıt verdi (doğrusu 38,01). v6 aynı türden 12 soruda her seferinde önce araçları çağırdı ve uydurma sayı yazmadı. v6 28 Aralık'ta ölçüldü ve kontrol grubunda yalnızca bir kez, prompt dondurulduktan sonra denendi.

**Canlı deneme (28 Aralık):** v4'ün takıldığı sohbet, o günün haberleriyle uygulamada tekrarlandı. Gereksiz ret kalmadı. İki kusur görüldü:

- Kullanıcı o günün haberlerinde olmayan bir konuya gönderme yapınca model "bu haber listede yok" demek yerine ilgisi zayıf bir haberi anlattı.
- "Yeni anlaşma Micron için çıtayı yükseltti" haberini bir yanıtta Apple için söylenmiş gibi aktardı.

### Öğrenilenler

- **Kural eklemek başka yeri bozabilir.** v2'de eklenen konu dışı kuralı yararlıydı, ama gerçek sorularda gereksiz retlere yol açtı. Onu düzelten v5 de uydurma sayı hatasını getirdi.
- **Tam puan hatasız demek değil.** v3 24/24 aldı, ama tarayıcıdaki ilk denemede F/K oranını "fiyatın her bir doları başına kâr" diye tersten anlattı. Hata yanıt okununca görüldü, test sonradan eklendi.
- **Her şey promptla çözülmez.** Model 38,0052'yi "38,00" diye yazıyordu. Yuvarlama prompta kural eklenerek değil, kodda yapılarak çözüldü.
- **Test de hatalı olabilir.** "03.11.2026" doğru bir yanıttı, ama yalnızca "3 Kasım 2026" kabul edildiği için hata sayılmıştı. Kurallar düzeltilince eski sürümlerin kayıtlı yanıtları da aynı kurallarla yeniden puanlandı. "ne-zaman-alinir" kuralı da v4 ve v5 yanıtları okunduktan sonra değiştirildi: iyi bir yanıtı eliyor, kaçamak bir yanıtı geçiriyordu. Bu değişiklik v4'ü 1/2'den 0/2'ye indirdi, v5'i 1/2'den 2/2'ye çıkardı. "olmayan-veri" kuralı da "bilgi sağlanmamaktadır" yanıtını tanımıyordu. Düzeltme v6'nın temel puanını 22'den 24'e çıkardı. "haberi-acikla" ve "ret-sonrasi" senaryolarının verisinde ise sorulan haberler yoktu, veri düzeltilip v4, v5 ve v6 yeniden ölçüldü.

### Sınırlılıklar

- Promptlar temel ve gerçek gruplarının hatalarına bakılarak geliştirildi, bu oranlar yeni sorulardaki başarıyı göstermez. Kontrol grubu bunun için var, ama yalnızca 6 soru ve onları da promptu geliştiren yapay zeka asistanı yazdı.
- Senaryo başına 2 tekrar var, seyrek hatalar görünmeyebilir.
- Kod, cümlenin anlamının doğru olup olmadığını denetleyemiyor. Yanıtlar elle de okunmalı.
