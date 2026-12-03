/**
 * Stockage local (localStorage) — CONTRAT PARTAGÉ.
 * Toutes les clés sont préfixées par "pc." pour ne pas entrer en collision.
 * Aucune donnée ne quitte le téléphone.
 */
const PREFIX = "pc.";

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function save<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* stockage plein ou indisponible : on ignore */
  }
}

export function remove(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    /* ignore */
  }
}

/** Toutes les données de l'app (pour export / sauvegarde). */
export function exportAll(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(PREFIX)) {
      try {
        out[k.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(k) ?? "null");
      } catch {
        /* ignore */
      }
    }
  }
  return out;
}

/** Restaure un export (remplace les clés présentes dans l'export). */
export function importAll(data: Record<string, unknown>): void {
  for (const [k, v] of Object.entries(data)) save(k, v);
}
