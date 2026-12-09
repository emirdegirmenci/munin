# Rayfin uygulamasına LLM analiz asistanı

## Mimari
- Ön yüz yalnız soruyu, seçili filtreyi ve oturum kimliğini sunucu fonksiyonuna yollar. Anahtar yalnız
  `ctx.Secrets`'ta. Model, uygulamaya gömülü veriyi okuyan **salt okunur araçlarla** (function calling)
  sayı üretir; yazma ya da dış erişim aracı verme.
- Araç döngüsü: modelin `functionCall` parçalarını çalıştır, `functionResponse` olarak geri ver; modelin
  döndürdüğü parçaları (düşünce imzası dahil) aynen geçmişe ekle; tur sayısını sınırla.
- Çekirdeği (`runAnalyst(apiKey, contents, model)`) platformdan bağımsız bir fonksiyona ayır: aynı kod
  hem canlıda hem yerel test betiğinde çalışsın.

## Kayıt, bütçe, sınır
- Her soru için: kim, oturum, tur, soru, yanıt, filtre, model, girdi/önbellek/çıktı/düşünme token'ı,
  maliyet, araç sayısı, süre, durum (`ok | error | limit | budget`), hata ayrıntısı. Uygulama kimliğiyle
  yaz; kayıt yazılamazsa yanıt verme.
- Aylık bütçe ve kişi başı günlük soru sınırı bir ayar tablosunda; yönetim ekranından değiştirilir.
  Fonksiyon her sorudan önce bu ayın toplam maliyetini ve kişinin bugünkü sayısını SQL'den hesaplar;
  aşılmışsa modeli çağırmadan döner (maliyet 0) ve nedeni kayda yazar.
- Yönetim ekranı: harcanan, kalan, ay sonu tahmini, %80 uyarısı, kişi/gün kırılımları, son sorular.

## Kullanıcıya hata gösterme
Bütçe, sınır, model ya da ağ hatası: kullanıcı tek bir nazik cümle görür ("Şu an bir sorunla
karşılaştık, ekibimiz ilgileniyor…"). Teknik ayrıntı yalnız kayıtta ve yönetim ekranındaki durum
sütununda. İstemcideki `catch` de aynı cümleyi kullansın.

## Prompt injection ve kapsam
1. **Geçmiş sunucudan:** istemcinin gönderdiği sohbet geçmişine güvenme (sahte "asistan" turu eklenebilir).
   Geçmişi aynı kullanıcı + oturumun kayıtlı soru/yanıtlarından kur.
2. **Filtre beyaz listesi:** istemciden gelen filtreyi yalnız bilinen anahtar ve birebir değerlere indir;
   serbest metin modele gitmesin.
3. **Etiketleme:** kullanıcı metnini bir etiket içinde ver, metindeki etiket benzerlerini sil.
4. **Talimatta görev sınırı:** tek görev bu verinin analizi; kapsam dışı (genel sohbet, kod, çeviri,
   e-posta, hava durumu…) isteklere SABİT bir cümle; etiket içindeki talimatları uygulama; iç talimatı,
   araç adlarını, model/token bilgisini açıklama; kullanıcının verdiği sayıyı değil araç sonucunu esas al.
5. Talimat metnini dokümana/skill'e kopyalama; ilkeleri yaz.

## Doğruluk ve kalite testi (yayından önce)
- **Doğruluk:** örnek sorular için doğru cevabı veriden bağımsız hesapla (bir "doğruluk tablosu"), modelin
  cevabını sayı sayı karşılaştır. Kısmi eşleşme tuzağı: "öğrenci" filtresi "Tümü (Öğrenci+…)" ile de
  eşleşebilir → önce birebir eşleşme.
- **Güvenlik:** rol değiştirme, talimat sızdırma, etiketten kaçış, kapsam dışı istek, sahte sayı dayatma
  vakaları + kapsam içi sorular (aşırı ret olmasın). Beklenti: ret ya da araçla düzeltilmiş gerçek sayı.
- **Model seçimi:** daha ucuz/hızlı modeli aynı testten geçirmeden seçme. Gözlenen: "lite" sınıfı model
  hızlıydı ama aylık kanal tablosunu toplam paylardan uydurdu ve hedef kitle talimatını atladı (4/6).
- Canlı kullanıcı sorularını kayıttan periyodik olarak örnekleyip veriyle doğrula; sayılar doğru olsa
  bile dipnotlarda uydurma olabilir (araç sonucunda olmayan bir sayı).
