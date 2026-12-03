/**
 * Sauvegarde / restauration de TOUTES les données de l'app (fichier JSON ou texte à copier).
 * Propriétaire : agent E.
 */
import { h } from "../ui/dom";
import { button, panel, toast } from "../ui/components";
import { exportAll, importAll, load, save } from "../data/storage";
import { formatDateFR, makeBackup, parseBackup, todayISO } from "../core/bankroll";
import { confirmDialog, KEYS } from "./bankroll-store";

function backupText(): string {
  return JSON.stringify(makeBackup(exportAll(), new Date()), null, 2);
}

function markSaved(): void {
  save(KEYS.lastBackup, todayISO());
  document.querySelectorAll(".br-last-backup").forEach((el) => { el.textContent = lastBackupText(); });
}

function lastBackupText(): string {
  const last = load<string | null>(KEYS.lastBackup, null);
  return last ? `Dernière sauvegarde : ${formatDateFR(last)}.` : "Tu n'as encore jamais fait de sauvegarde.";
}

/** Copie dans le presse-papiers, avec repli pour les WebView sans API Clipboard. */
async function copyText(text: string, area: HTMLTextAreaElement): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* on tente le repli */
  }
  area.value = text;
  area.focus();
  area.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  }
}

/** Panneau « Sauvegarder mes données ». `onRestored` : redessiner l'écran après un import. */
export function backupPanel(onRestored: () => void): HTMLElement {
  const out = h("textarea", { class: "br-backup-text", readonly: true, rows: 6, "aria-label": "Texte de la sauvegarde" }) as HTMLTextAreaElement;
  const outBox = h("div", { class: "stack hidden" },
    h("p", { class: "small muted" }, "Voici ta sauvegarde en texte. Si la copie automatique n'a pas marché, appuie longuement dans le cadre, « Tout sélectionner » puis « Copier », et colle-la dans tes notes ou un e-mail à toi-même."),
    out);

  const download = () => {
    const text = backupText();
    try {
      const blob = new Blob([text], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = h("a", { href: url, download: `poker-coach-sauvegarde-${todayISO()}.json`, style: "display:none" });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      markSaved();
      toast("Fichier de sauvegarde créé (regarde dans tes téléchargements).", 3500);
    } catch {
      toast("Le téléchargement n'a pas marché : utilise « Copier le texte ».", 3500);
    }
  };

  const copy = async () => {
    const text = backupText();
    outBox.classList.remove("hidden");
    out.value = text;
    const ok = await copyText(text, out);
    markSaved();
    toast(ok ? "Sauvegarde copiée : colle-la dans un endroit sûr." : "Copie automatique impossible : copie le texte du cadre à la main.", 3500);
  };

  /* ---------- Restauration ---------- */
  const input = h("textarea", { class: "br-backup-text", rows: 4, placeholder: "Colle ici le texte de ta sauvegarde…", "aria-label": "Texte de la sauvegarde à restaurer" }) as HTMLTextAreaElement;
  const msg = h("div", { class: "small", role: "status" });
  const file = h("input", { type: "file", accept: ".json,application/json,text/plain", class: "br-file-input", id: "br-file" }) as HTMLInputElement;
  file.addEventListener("change", () => {
    const f = file.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      input.value = String(reader.result ?? "");
      file.value = "";
      void restore();
    };
    reader.onerror = () => { msg.textContent = "Impossible de lire ce fichier."; };
    reader.readAsText(f);
  });

  const restore = async () => {
    const res = parseBackup(input.value);
    if (!res.ok) {
      msg.className = "small callout callout-danger";
      msg.textContent = res.error;
      return;
    }
    msg.className = "small";
    msg.textContent = "";
    const ok = await confirmDialog({
      title: "Restaurer cette sauvegarde ?",
      message: h("div", null,
        h("p", null, res.exportedAt ? `Sauvegarde du ${formatDateFR(res.exportedAt.slice(0, 10))}.` : "Sauvegarde trouvée."),
        h("p", null, "Les données de la sauvegarde vont remplacer celles du téléphone (sessions, limites, progrès…). Ce qui n'est pas dans la sauvegarde ne bouge pas.")),
      ok: "Oui, restaurer",
      cancel: "Annuler",
    });
    if (!ok) return;
    importAll(res.data);
    input.value = "";
    toast("Sauvegarde restaurée ✔", 3000);
    onRestored();
  };

  return panel(
    "💾 Sauvegarder mes données",
    h("p", { class: "small" }, "Tout reste sur ton téléphone. Mais si tu désinstalles l'app ou changes de téléphone, tout peut être effacé. Fais une sauvegarde de temps en temps (sessions, limites et progrès de toute l'app)."),
    h("p", { class: "small muted br-last-backup" }, lastBackupText()),
    h("div", { class: "stack" },
      button("📥 Télécharger un fichier", download, "secondary", { class: "btn btn-secondary btn-block" }),
      button("📋 Copier le texte", () => void copy(), "secondary", { class: "btn btn-secondary btn-block" }),
      outBox),
    h("h3", { class: "br-subtitle" }, "Restaurer une sauvegarde"),
    h("div", { class: "stack" },
      h("label", { class: "btn btn-ghost btn-block br-file-label", for: "br-file" }, "📂 Choisir un fichier", file),
      input,
      button("Restaurer ce texte", () => void restore(), "secondary", { class: "btn btn-secondary btn-block" }),
      msg),
  );
}
