import type { FailureReason } from "@/lib/result";

const MESSAGES: Record<FailureReason, string> = {
  missing_key: "bağlantısı kurulmamış. .env dosyasına bilgisini ekle.",
  invalid_key: "anahtarı kabul etmedi. .env dosyasındaki değeri kontrol et.",
  rate_limited: "istek sınırına ulaşıldı. Bir dakika sonra tekrar dene.",
  daily_limit: "günlük ücretsiz istek sınırı doldu. Yarın tekrar dene.",
  not_found: "bu sembol için kayıt bulamadı.",
  unavailable: "şu anda yanıt vermiyor. Biraz sonra tekrar dene.",
};

export function Failure({
  source,
  reason,
}: {
  source: string;
  reason: FailureReason;
}) {
  return (
    <p className="text-muted">
      {source} {MESSAGES[reason]}
    </p>
  );
}
