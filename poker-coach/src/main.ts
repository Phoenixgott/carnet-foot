/**
 * Point d'entrée : coque de l'application (en-tête, onglets, routeur par adresse #/…).
 * Propriétaire : le chef. Les écrans sont enregistrés ici une fois pour toutes.
 */
import "./styles/base.css";
import { h, mount } from "./ui/dom";
import type { Screen, ScreenContext } from "./ui/screen";
import { load, save } from "./data/storage";
import { screen as home } from "./screens/home";
import { screen as calc } from "./screens/calculator";
import { screen as train } from "./screens/trainer";
import { screen as learn } from "./screens/learn";
import { screen as bankroll } from "./screens/bankroll";
import { screen as lessons } from "./screens/lessons";
import { screen as charts } from "./screens/charts";
import { screen as glossary } from "./screens/glossary";
import { screen as pushfold } from "./screens/pushfold";
import { screen as responsible } from "./screens/responsible";
import { screen as about } from "./screens/about";
import { screen as table } from "./screens/table";
import { screen as hand } from "./screens/hand";

const SCREENS: Screen[] = [home, calc, train, learn, bankroll, lessons, charts, glossary, pushfold, responsible, about, table, hand];
const TABS: { id: string; icon: string; label: string }[] = [
  { id: "home", icon: "🏠", label: "Accueil" },
  { id: "calc", icon: "🧮", label: "Calculs" },
  { id: "train", icon: "🎯", label: "Entraîner" },
  { id: "learn", icon: "📚", label: "Apprendre" },
  { id: "bankroll", icon: "💰", label: "Bankroll" },
];
const byId = new Map(SCREENS.map((s) => [s.id, s]));

const appRoot = document.getElementById("app")!;
let cleanup: void | (() => void);

function navigate(path: string): void {
  location.hash = "#/" + path.replace(/^#?\/?/, "");
}

function parseHash(): { id: string; params: string[] } {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  return { id: parts[0] ?? "home", params: parts.slice(1) };
}

function render(): void {
  if (typeof cleanup === "function") {
    try { cleanup(); } catch { /* ignore */ }
  }
  cleanup = undefined;

  if (!load("gate.accepted", false)) {
    renderGate();
    return;
  }

  const { id, params } = parseHash();
  const screen = byId.get(id) ?? home;
  const titleEl = h("h1", null, screen.title);
  const isTab = screen.tab && params.length === 0;
  const header = h(
    "header",
    { class: "app-header" },
    isTab ? null : h("button", { class: "back", type: "button", "aria-label": "Retour", onclick: () => history.length > 1 ? history.back() : navigate("home") }, "‹"),
    titleEl,
  );
  const main = h("main", { class: "app-main", id: "main" });
  const activeTab = TABS.some((t) => t.id === screen.id) ? screen.id : tabFor(screen.id);
  const tabbar = h(
    "nav",
    { class: "tabbar", "aria-label": "Navigation principale" },
    TABS.map((t) =>
      h("a", { class: ["tab", t.id === activeTab && "active"], href: `#/${t.id}` }, h("span", { class: "tab-icon" }, t.icon), h("span", null, t.label)),
    ),
  );
  mount(appRoot, h("div", { class: "app" }, header, main, tabbar));

  const ctx: ScreenContext = {
    params,
    navigate,
    setTitle: (t) => { titleEl.textContent = t; },
  };
  try {
    cleanup = screen.render(main, ctx);
  } catch (err) {
    console.error(err);
    mount(main, h("div", { class: "panel callout callout-danger" }, "Oups, cet écran a rencontré un problème. ", h("a", { href: "#/home" }, "Retour à l'accueil")));
  }
  window.scrollTo(0, 0);
}

/** Onglet à surligner pour les écrans secondaires. */
function tabFor(id: string): string {
  if (["lessons", "charts", "glossary", "pushfold"].includes(id)) return "learn";
  if (id === "responsible") return "bankroll";
  if (id === "table") return "train";
  if (id === "main") return "calc";
  return "home";
}

/** Premier lancement : 18 ans et plus, et règle d'or (pas d'usage pendant une partie en ligne). */
function renderGate(): void {
  const check18 = h("input", { type: "checkbox", id: "g18" }) as HTMLInputElement;
  const checkRules = h("input", { type: "checkbox", id: "grules" }) as HTMLInputElement;
  const go = h("button", { class: "btn btn-primary btn-block", type: "button", disabled: true, onclick: () => { save("gate.accepted", true); render(); } }, "C'est parti");
  const update = () => { go.disabled = !(check18.checked && checkRules.checked); };
  check18.addEventListener("change", update);
  checkRules.addEventListener("change", update);
  mount(
    appRoot,
    h(
      "div",
      { class: "gate" },
      h("div", { class: "center", style: "font-size:3rem" }, "♠♥♦♣"),
      h("h1", { class: "center" }, "Poker Coach"),
      h("p", null, "Ton coach de poker de poche : calculs de cotes, tableaux de mains, entraînements, leçons et suivi de bankroll. Tout reste sur ton téléphone, sans connexion."),
      h("div", { class: "callout callout-warning" },
        h("strong", null, "Règle d'or : "),
        "on s'entraîne ici ", h("strong", null, "en dehors des tables"), ". Les salles de poker en ligne (Unibet comprise) interdisent les outils d'aide en temps réel pendant une partie : risque de fermeture du compte et de saisie des gains."),
      h("div", { class: "callout callout-info" },
        "Le poker reste un jeu d'argent avec une part de hasard : aucune méthode ne garantit de gagner. Ne joue que l'argent que tu peux te permettre de perdre. Besoin d'aide ? Joueurs Info Service : 09 74 75 13 13 (appel non surtaxé)."),
      h("label", { class: "list-item", for: "g18" }, check18, "J'ai 18 ans ou plus"),
      h("div", { style: "height:8px" }),
      h("label", { class: "list-item", for: "grules" }, checkRules, "J'utilise l'app pour apprendre, pas pendant une partie en cours"),
      h("div", { style: "height:16px" }),
      go,
    ),
  );
}

window.addEventListener("hashchange", render);
render();
