"use client";

import { useState } from "react";
import type { Label, LabeledNews, SetName } from "@/lib/labels";
import { saveLabel } from "./actions";

const RELEVANCE: [Label["relevance"], string, string][] = [
  ["direct", "Doğrudan", "Şirket haberin konularından biri"],
  ["indirect", "Dolaylı", "Haber başka bir şey hakkında, ama şirketi anıyor ya da işini etkiliyor"],
  ["none", "İlgisi yok", "Bağ yok, isim benzerliği ya da şirket yalnızca görüş kaynağı"],
];

const IMPACT: [Label["impact"], string, string][] = [
  ["positive", "Olumlu", "Olay şirketin lehine"],
  ["negative", "Olumsuz", "Olay şirketin aleyhine"],
  ["neutral", "Nötr", "Etki yok, belirsiz ya da dengeli"],
];

const CARD_ID = "news-card";

const nextOpen = (items: LabeledNews[], from: number) => {
  const order = items.map((_, i) => (from + i) % items.length);
  return order.find((i) => items[i].label === null) ?? from;
};

export function Labeler({
  set,
  initialItems,
}: {
  set: SetName;
  initialItems: LabeledNews[];
}) {
  const [items, setItems] = useState(initialItems);
  const [index, setIndex] = useState(() => nextOpen(initialItems, 0));
  const item = items[index];
  const done = items.filter((i) => i.label !== null).length;

  function handleSaved(label: Label) {
    const updated = items.map((i) => (i.id === item.id ? { ...i, label } : i));
    setItems(updated);
    setIndex(nextOpen(updated, index));
    requestAnimationFrame(() => {
      const card = document.getElementById(CARD_ID);
      card?.focus({ preventScroll: true });
      card?.scrollIntoView({ block: "start" });
    });
  }

  return (
    <>
      <p className="mt-1 text-muted" role="status">
        {done === items.length
          ? `${items.length} haberin hepsi etiketlendi. İstersen dönüp değiştirebilirsin.`
          : `${items.length} haberden ${done} tanesi etiketlendi.`}
      </p>
      <progress
        value={done}
        max={items.length}
        aria-label="Etiketlenen haber"
        className="mt-3 h-2 w-full max-w-2xl [&::-webkit-progress-bar]:bg-line [&::-webkit-progress-value]:bg-accent"
      />

      <Rules />

      <div className="mt-6 flex max-w-2xl items-center justify-between text-sm">
        <button
          onClick={() => setIndex(index - 1)}
          disabled={index === 0}
          className="rounded-md border border-line px-3 py-1.5 disabled:opacity-40"
        >
          Önceki
        </button>
        <span className="text-muted">Haber {index + 1}</span>
        <button
          onClick={() => setIndex(index + 1)}
          disabled={index === items.length - 1}
          className="rounded-md border border-line px-3 py-1.5 disabled:opacity-40"
        >
          Sonraki
        </button>
      </div>

      <Card key={item.id} set={set} item={item} onSaved={handleSaved} />
    </>
  );
}

function Rules() {
  return (
    <details className="mt-4 max-w-2xl text-sm">
      <summary className="cursor-pointer text-accent">Etiketleme kuralları</summary>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
        <li>Yalnızca başlık ve özete bak, dışarıdan bildiğini ekleme.</li>
        <li>Hisse fiyatının hareketine değil, haberdeki olaya bak.</li>
        <li>
          Şirketin yalnızca içinde olduğu bir grubun adı geçiyorsa, örneğin
          &quot;Magnificent Seven&quot;, ilgisi yok.
        </li>
        <li>
          Analist not artırırsa olumlu, indirirse olumsuz. Yeni gerekçe olmadan aynı
          notu yinelerse nötr.
        </li>
        <li>Olumlu ve olumsuz yanlar dengeliyse nötr.</li>
      </ul>
    </details>
  );
}

function Card({
  set,
  item,
  onSaved,
}: {
  set: SetName;
  item: LabeledNews;
  onSaved: (label: Label) => void;
}) {
  const [label, setLabel] = useState<Partial<Label>>(item.label ?? item.draft ?? {});
  const [state, setState] = useState<"idle" | "saving" | "failed">("idle");

  async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const { relevance, impact } = label;
    if (!relevance || !impact) return;
    setState("saving");
    const clean = { relevance, impact };
    try {
      await saveLabel(set, item.id, clean);
    } catch {
      setState("failed");
      return;
    }
    onSaved(clean);
  }

  return (
    <form
      id={CARD_ID}
      tabIndex={-1}
      onSubmit={handleSubmit}
      className="mt-4 max-w-2xl outline-none rounded-lg border border-line bg-surface p-5"
    >
      <p className="font-medium text-accent">{item.company}</p>
      <h2 className="mt-2 text-lg font-semibold" lang="en">
        {item.headline}
      </h2>
      <p className="mt-2 break-words text-muted" lang="en">
        {item.summary}
      </p>

      {item.draft && (
        <p className="mt-4 border-t border-line pt-4">
          <span className="font-medium">Claude&apos;un taslağı:</span> {item.draft.note}
        </p>
      )}

      <Choice
        legend={`Haberin ${item.company} ile ilgisi`}
        name="relevance"
        options={RELEVANCE}
        value={label.relevance}
        onChange={(relevance) =>
          setLabel({
            relevance,
            // "İlgisi yok"un getirdiği nötr, başka bir ilgi seçilince taşınmaz.
            impact:
              relevance === "none"
                ? "neutral"
                : label.relevance === "none"
                  ? undefined
                  : label.impact,
          })
        }
      />
      <Choice
        legend="Şirket için etkisi"
        name="impact"
        options={IMPACT}
        value={label.impact}
        disabled={label.relevance === "none"}
        onChange={(impact) => setLabel({ ...label, impact })}
      />

      <button
        disabled={state === "saving" || !label.relevance || !label.impact}
        className="mt-6 rounded-md bg-accent px-4 py-2 font-medium text-on-accent hover:opacity-90 disabled:opacity-60"
      >
        {item.label ? "Değişikliği kaydet" : "Kaydet ve devam et"}
      </button>
      {state === "failed" && (
        <p role="alert" className="mt-2 text-sm text-loss">
          Kaydedilemedi. Geliştirme sunucusunun çalıştığını kontrol edip tekrar dene.
        </p>
      )}
    </form>
  );
}

function Choice<T extends string>({
  legend,
  name,
  options,
  value,
  disabled,
  onChange,
}: {
  legend: string;
  name: string;
  options: [T, string, string][];
  value: T | undefined;
  disabled?: boolean;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset disabled={disabled} className="mt-5 disabled:opacity-50">
      <legend className="font-medium">{legend}</legend>
      <div className="mt-2 space-y-2">
        {options.map(([key, title, description]) => (
          <label key={key} className="flex cursor-pointer items-baseline gap-3">
            <input
              type="radio"
              name={name}
              value={key}
              checked={value === key}
              onChange={() => onChange(key)}
              className="accent-accent"
            />
            <span>
              {title} <span className="text-sm text-muted">({description})</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
