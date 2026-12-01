"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MEAL_TYPE_ICONS, MEAL_TYPE_LABELS, NUTRIENT_ICONS, type MealType } from "@/lib/types";

export interface RecordNutrient {
  key: string;
  name: string;
  unit: string;
}

interface RecordCardProps {
  id: string;
  mealType: MealType;
  imageId: string | null;
  items: {
    id: string;
    itemName: string;
    quantity: number;
    unit: string;
    estimatedByAI: boolean;
    /** JSON of the nutrient amounts saved with the item, keyed by nutrient key */
    nutrientSnapshot: string;
  }[];
  /** trackable nutrients in display order */
  nutrients: RecordNutrient[];
  createdAt: string;
}

const SUMMARY_KEYS = ["calorie", "protein", "fat", "carbohydrate"];

function parseSnapshot(json: string): Record<string, number> {
  try {
    return JSON.parse(json) as Record<string, number>;
  } catch {
    return {};
  }
}

const fmt = (n: number | undefined) =>
  n === undefined ? "—" : n.toLocaleString("zh-TW", { maximumFractionDigits: 1 });

export default function RecordCard({ id, mealType, imageId, items, nutrients, createdAt }: RecordCardProps) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [open, setOpen] = useState(false);

  const parsed = items.map((item) => ({ ...item, amounts: parseSnapshot(item.nutrientSnapshot) }));
  const total: Record<string, number> = {};
  for (const item of parsed) {
    for (const [key, value] of Object.entries(item.amounts)) total[key] = (total[key] ?? 0) + value;
  }
  const byKey = new Map(nutrients.map((n) => [n.key, n]));
  const summary = SUMMARY_KEYS.map((key) => byKey.get(key)).filter((n): n is RecordNutrient => n !== undefined);

  async function handleDelete() {
    if (!confirm("確定要刪除這筆紀錄嗎?")) return;
    setDeleting(true);
    try {
      await fetch(`/api/records/${id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex gap-3 rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
      {imageId && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/uploads/${imageId}`}
          alt=""
          className="h-16 w-16 shrink-0 rounded-lg object-cover"
        />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">
            {MEAL_TYPE_ICONS[mealType]} {MEAL_TYPE_LABELS[mealType]}
          </span>
          <span className="text-xs text-gray-400">
            {new Date(createdAt).toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>
        <ul className="mt-1 text-sm text-gray-600">
          {items.map((item) => (
            <li key={item.id}>
              {item.itemName} × {item.quantity} {item.unit}
              {item.estimatedByAI && <span className="ml-1 text-xs text-emerald-600">(AI 估算)</span>}
            </li>
          ))}
        </ul>

        {summary.length > 0 && (
          <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500">
            {summary.map((n) => (
              <span key={n.key}>
                <span aria-hidden>{NUTRIENT_ICONS[n.key] ?? "•"}</span> {n.name}{" "}
                <span className="font-medium text-gray-700">
                  {fmt(total[n.key])} {n.unit}
                </span>
              </span>
            ))}
          </p>
        )}

        {open && (
          <div className="mt-2 overflow-x-auto rounded-lg border border-gray-100">
            <table className="w-full text-xs">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="sticky left-0 bg-gray-50 px-2 py-1.5 text-left font-medium">營養素</th>
                  {parsed.map((item) => (
                    <th key={item.id} className="whitespace-nowrap px-2 py-1.5 text-right font-medium">
                      {item.itemName}
                    </th>
                  ))}
                  {parsed.length > 1 && (
                    <th className="whitespace-nowrap px-2 py-1.5 text-right font-semibold text-gray-700">合計</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {nutrients.map((n) => (
                  <tr key={n.key} className="border-t border-gray-100">
                    <td className="sticky left-0 whitespace-nowrap bg-white px-2 py-1.5 text-gray-600">
                      {n.name}({n.unit})
                    </td>
                    {parsed.map((item) => (
                      <td key={item.id} className="px-2 py-1.5 text-right tabular-nums text-gray-700">
                        {fmt(item.amounts[n.key])}
                      </td>
                    ))}
                    {parsed.length > 1 && (
                      <td className="px-2 py-1.5 text-right font-semibold tabular-nums text-gray-900">
                        {fmt(total[n.key])}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-2 flex gap-4 text-xs">
          <button onClick={() => setOpen((v) => !v)} className="text-emerald-700 underline">
            {open ? "收起營養成分" : "查看營養成分"}
          </button>
          <button onClick={handleDelete} disabled={deleting} className="text-red-600 underline disabled:opacity-50">
            刪除
          </button>
        </div>
      </div>
    </div>
  );
}
