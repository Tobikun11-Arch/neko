"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { LayerGroup, Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import type { AnimalStatus, ShelterAnimal } from "@/lib/api/shelterApi";
import { ANIMAL_STATUS_LABELS, formatDate } from "@/lib/neko/labels";
import { getFriendlyErrorMessage } from "@/lib/api/getFriendlyErrorMessage";
import { useShelterAnimals } from "@/lib/hooks/shelter/useShelter";
import { DEFAULT_CENTER, addTiles } from "@/components/admin/LocationPicker";
import {
  FilterChips,
  Notice,
  PageHeader,
  Panel,
  SkeletonPage,
} from "@/components/admin/ui";

const ANIMALS = "/admin/dashboard?tab=animals";

// Same hues as the status dots elsewhere in the dashboard
const STATUS_COLOR: Record<AnimalStatus, string> = {
  in_recovery: "#f59e0b",
  available: "#3b7a4b",
  adopted: "#6b5e54",
  deceased: "#1f1a17",
};

type Pin = ShelterAnimal & { rescueLat: number; rescueLng: number };
const hasPin = (a: ShelterAnimal): a is Pin =>
  a.rescueLat !== null && a.rescueLng !== null;

function RescueMap({
  pins,
  onOpen,
}: {
  pins: Pin[];
  onOpen: (id: string) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);
  const [L, setL] = useState<typeof import("leaflet") | null>(null);
  const openRef = useRef(onOpen);
  useEffect(() => {
    openRef.current = onOpen;
  }, [onOpen]);

  // Leaflet touches `window`, so load it only in the browser
  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((lib) => {
      if (cancelled || !el.current || map.current) return;
      map.current = lib.map(el.current).setView(DEFAULT_CENTER, 14);
      addTiles(lib, map.current);
      layer.current = lib.layerGroup().addTo(map.current);
      setL(lib);
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!L || !map.current || !layer.current) return;
    layer.current.clearLayers();
    for (const a of pins) {
      // built with textContent so a name can never inject HTML into the popup
      const box = document.createElement("div");
      const name = box.appendChild(document.createElement("strong"));
      name.textContent = a.name;
      const meta = box.appendChild(document.createElement("div"));
      meta.textContent = `${ANIMAL_STATUS_LABELS[a.status]} · ${a.rescueBarangay ? `Brgy. ${a.rescueBarangay} · ` : ""}${formatDate(a.rescuedOn)}`;
      const open = box.appendChild(document.createElement("button"));
      open.type = "button";
      open.textContent = "Open record";
      open.style.cssText =
        "margin-top:6px;font-weight:600;color:#c2410c;text-decoration:underline";
      open.onclick = () => openRef.current(a.id);
      L.circleMarker([a.rescueLat, a.rescueLng], {
        radius: 8,
        color: "#ffffff",
        weight: 2,
        fillColor: STATUS_COLOR[a.status],
        fillOpacity: 0.95,
      })
        .bindPopup(box)
        .addTo(layer.current);
    }
    if (pins.length)
      map.current.fitBounds(
        L.latLngBounds(pins.map((p) => [p.rescueLat, p.rescueLng])),
        { padding: [32, 32], maxZoom: 16 },
      );
  }, [L, pins]);

  return (
    <div
      ref={el}
      role="region"
      aria-label="Map of rescue locations"
      className="relative z-0 h-[420px] w-full md:h-[520px]"
    />
  );
}

export function RescueMapPanel() {
  const router = useRouter();
  const [status, setStatus] = useState<AnimalStatus | "all">("all");
  // shortcut: the list endpoint returns the newest 200 animals; page it if the shelter passes that
  const { data, isLoading, error } = useShelterAnimals({
    status: status === "all" ? undefined : status,
  });
  // same list object between renders, so the map only redraws when the animals change
  const pins = useMemo(() => data?.filter(hasPin) ?? [], [data]);

  if (isLoading) return <SkeletonPage />;
  if (error || !data)
    return (
      <Notice tone="error">
        {getFriendlyErrorMessage(error, "Could not load the rescue map.")}
      </Notice>
    );

  const unpinned = data.filter((a) => !hasPin(a));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rescue map"
        description={`${pins.length} of ${data.length} ${data.length === 1 ? "animal has" : "animals have"} a pin where they were found.`}
        actions={
          <FilterChips
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All" },
              { value: "in_recovery", label: "In recovery" },
              { value: "available", label: "Available" },
              { value: "adopted", label: "Adopted" },
            ]}
          />
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel className="overflow-hidden">
          <RescueMap
            pins={pins}
            onOpen={(id) => router.push(`${ANIMALS}&id=${id}`)}
          />
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
            <ul
              aria-label="Legend"
              className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-soft"
            >
              {(Object.keys(STATUS_COLOR) as AnimalStatus[]).map((s) => (
                <li key={s} className="flex items-center gap-1.5">
                  <span
                    aria-hidden
                    className="size-2.5 rounded-full"
                    style={{ background: STATUS_COLOR[s] }}
                  />
                  {ANIMAL_STATUS_LABELS[s]}
                </li>
              ))}
            </ul>
            <Link
              href={ANIMALS}
              className="text-[13px] font-medium text-ink underline decoration-ink/25 underline-offset-4 hover:decoration-ink"
            >
              See them as a list
            </Link>
          </div>
        </Panel>

        <Panel title="Not on the map">
          {unpinned.length ? (
            <>
              <p className="px-5 pb-2 text-[13px] text-ink-soft">
                No pin yet. Open one and tap the map where they were found.
              </p>
              <ul className="px-2 pb-2">
                {unpinned.slice(0, 12).map((a) => (
                  <li key={a.id}>
                    <Link
                      href={`${ANIMALS}&id=${a.id}&mode=edit`}
                      className="flex items-baseline justify-between gap-3 rounded-lg px-3 py-2 hover:bg-cream"
                    >
                      <span className="truncate text-[15px] font-medium">
                        {a.name}
                      </span>
                      <span className="shrink-0 text-[13px] text-ink-muted">
                        {a.rescueBarangay
                          ? `Brgy. ${a.rescueBarangay}`
                          : formatDate(a.rescuedOn)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {unpinned.length > 12 ? (
                <p className="px-5 pb-4 text-[13px] text-ink-muted">
                  and {unpinned.length - 12} more
                </p>
              ) : null}
            </>
          ) : (
            <p className="px-5 pb-4 text-[15px] text-ink-soft">
              Every animal in this list has a pin.
            </p>
          )}
        </Panel>
      </div>
    </div>
  );
}
