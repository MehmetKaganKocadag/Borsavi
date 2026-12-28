import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { isSetName, SETS } from "@/lib/labels";
import { labelingEnabled, readDataset } from "./dataset";
import { Labeler } from "./labeler";

export const metadata: Metadata = { title: "Test seti" };

export default function LabelPage({ searchParams }: PageProps<"/etiket">) {
  if (!labelingEnabled) notFound();
  return (
    <>
      <h1 className="text-2xl font-semibold">Test setini etiketle</h1>
      <Suspense fallback={<p className="mt-6 text-muted">Yükleniyor…</p>}>
        <Dataset searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Dataset({ searchParams }: Pick<PageProps<"/etiket">, "searchParams">) {
  await connection();
  const requested = (await searchParams).set;
  const set = isSetName(requested) ? requested : "bagimsiz";
  return (
    <>
      <nav aria-label="Test setleri" className="mt-3 flex gap-4 text-sm">
        {Object.entries(SETS).map(([name, { title }]) => (
          <Link
            key={name}
            href={`/etiket?set=${name}`}
            aria-current={name === set ? "page" : undefined}
            className="text-muted hover:text-accent aria-[current]:font-medium aria-[current]:text-accent"
          >
            {title}
          </Link>
        ))}
      </nav>
      <Labeler key={set} set={set} initialItems={readDataset(set)} />
    </>
  );
}
