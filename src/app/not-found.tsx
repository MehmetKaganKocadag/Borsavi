import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Sayfa bulunamadı</h1>
      <p className="mt-2 text-muted">
        Adres ya da hisse sembolü hatalı olabilir.{" "}
        <Link href="/" className="text-accent underline">
          Takip listesine dön
        </Link>
      </p>
    </>
  );
}
