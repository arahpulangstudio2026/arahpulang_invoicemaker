import { useEffect, useMemo, useRef, useState } from "react";
import { PriceItem, formatRupiah } from "../types/invoice";

/* ===== Kotak pilih paket yang bisa di-search =====
 * Ketik sebagian nama paket (urutan kata bebas), misalnya "mc fam", "jabal all",
 * "couple mekkah". Pilih dengan klik, atau panah atas/bawah lalu Enter.
 */

// Ejaan lain yang sering diketik admin -> ejaan di daftar harga
const ALIASES: Record<string, string> = {
  mekkah: "mecca",
  makkah: "mecca",
  mekah: "mecca",
  makah: "mecca",
  madinah: "madina",
  medina: "madina",
  medinah: "madina",
  minclip: "mini clip",
  miniclip: "mini clip",
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[-_/().,+]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(query: string): string[] {
  return normalize(query)
    .split(" ")
    .filter(Boolean)
    .map((t) => ALIASES[t] ?? t);
}

/** Semua kata yang diketik harus ada di nama paket (urutan bebas) */
function matches(name: string, words: string[]): boolean {
  const n = normalize(name);
  return words.every((w) => n.includes(w));
}

export default function PackageSearch({
  value,
  options,
  onChange,
  placeholder = "Ketik nama paket, contoh: mc family",
}: {
  value: string;
  options: PriceItem[];
  onChange: (name: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const filtered = useMemo(() => {
    const words = tokens(query);
    if (words.length === 0) return options;
    return options.filter((o) => matches(o.name, words));
  }, [query, options]);

  // Tutup daftar kalau klik di luar kotak
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, [open]);

  // Jaga item yang disorot tetap kelihatan saat pakai panah
  useEffect(() => {
    const el = listRef.current?.children[active] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const openList = () => {
    setOpen(true);
    setQuery("");
    const idx = options.findIndex((o) => o.name === value);
    setActive(idx >= 0 ? idx : 0);
  };

  const choose = (name: string) => {
    onChange(name);
    setOpen(false);
    setQuery("");
    inputRef.current?.blur();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
      e.preventDefault();
      openList();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filtered[active]) choose(filtered[active].name);
    } else if (e.key === "Escape") {
      setOpen(false);
      setQuery("");
    } else if (e.key === "Tab") {
      setOpen(false);
      setQuery("");
    }
  };

  const selected = options.find((o) => o.name === value);

  return (
    <div ref={wrapRef} className="relative">
      <div className="relative">
        <svg
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gold-500"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z" />
        </svg>
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          autoComplete="off"
          value={open ? query : value ? `${value}${selected ? ` — ${formatRupiah(selected.price)}` : ""}` : ""}
          placeholder={open && value ? value : placeholder}
          onFocus={openList}
          onClick={() => !open && openList()}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
          className="w-full pl-10 pr-10 min-h-[44px] py-3 border-2 border-gold-200 rounded-xl text-[16px] sm:text-sm font-medium
            focus:ring-2 focus:ring-gold-400 focus:border-gold-500 outline-none transition-all
            bg-white hover:border-gold-300 placeholder:text-slate-400 placeholder:font-normal"
        />
        {(value || query) && (
          <button
            type="button"
            aria-label="Kosongkan pilihan"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (query) {
                setQuery("");
                setActive(0);
                inputRef.current?.focus();
              } else {
                onChange("");
              }
            }}
            className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-red-500 rounded-lg"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {open && (
        <div className="absolute z-30 left-0 right-0 mt-1 bg-white border-2 border-gold-200 rounded-xl shadow-lg overflow-hidden">
          {filtered.length === 0 ? (
            <p className="px-4 py-3 text-sm text-slate-500">
              Paket "{query}" tidak ditemukan. Cek ejaan atau daftar harga di Google Sheet.
            </p>
          ) : (
            <ul ref={listRef} role="listbox" className="max-h-72 overflow-y-auto py-1">
              {filtered.map((o, i) => (
                <li
                  key={o.name}
                  role="option"
                  aria-selected={o.name === value}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(o.name)}
                  onMouseEnter={() => setActive(i)}
                  className={`flex items-center justify-between gap-3 px-4 min-h-[44px] py-2 cursor-pointer text-[16px] sm:text-sm ${
                    i === active ? "bg-gold-50" : ""
                  } ${o.name === value ? "font-semibold text-gold-700" : "text-slate-700"}`}
                >
                  <span>{o.name}</span>
                  <span className="shrink-0 text-gold-600 font-medium">{formatRupiah(o.price)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
