import { Watchlist } from "@/components/watchlist";

export default function Home() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Takip listem</h1>
      <p className="mt-1 text-muted">
        Haberlerini ve SEC bildirimlerini görmek için bir hisse seç.
      </p>
      <Watchlist />
    </>
  );
}
