import { App as AppNative } from '@capacitor/app';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type Etat, accepterOubliees, enregistrerProfil, planDe } from '../etat';
import { SEMAINE_MARATHON } from '../moteur/calendrier';
import { isoLocal } from '../moteur/dates';
import { prochaineAValider } from '../moteur/plan';
import { heureDesRappels, rappelsAProgrammer } from '../moteur/rappels';
import { synchroniser } from '../rappels';
import { enregistrer } from '../stockage';
import { Aujourdhui } from './Aujourdhui';
import { Contexte, type Onglet, empilerRetour, retour } from './contexte';
import { Picto } from './dessins';
import { Intro } from './Intro';
import { Menu } from './Menu';
import { Onboarding } from './Onboarding';
import { Programme } from './Programme';
import { Progres } from './Progres';

const ONGLETS = [
  { id: 'jour', nom: 'Aujourd\'hui', picto: 'soleil' }, { id: 'programme', nom: 'Programme', picto: 'calendrier' },
  { id: 'progres', nom: 'Progrès', picto: 'tulipe' }, { id: 'menu', nom: 'Menu', picto: 'menu' },
] as const;

export function App({ initial }: { initial: Etat }) {
  const [etat, setEtat] = useState(initial);
  const [aujourdhui, setAujourdhui] = useState(() => isoLocal(new Date()));
  const [onglet, setOnglet] = useState<Onglet>('jour');
  const [semaine, setSemaine] = useState<number | null>(null);
  const [tour, setTour] = useState(0);
  const [explique, setExplique] = useState(false);
  const [rejouer, setRejouer] = useState(false);
  const [annonce, setAnnonce] = useState<string | null>(null);

  const agir = useCallback((f: (e: Etat) => Etat) => setEtat((e) => f(e)), []);
  const premier = useRef(true);
  useEffect(() => { if (premier.current) premier.current = false; else enregistrer(etat); }, [etat]);

  // La date suit le téléphone, même si l'app reste ouverte la nuit.
  useEffect(() => {
    const maj = () => setAujourdhui(isoLocal(new Date()));
    document.addEventListener('visibilitychange', maj);
    const id = setInterval(maj, 60_000);
    return () => { document.removeEventListener('visibilitychange', maj); clearInterval(id); };
  }, []);

  // Une semaine commencée sans réponse est gardée telle que proposée.
  useEffect(() => agir((e) => accepterOubliees(e, aujourdhui)), [agir, aujourdhui]);

  useEffect(() => {
    const p = AppNative.addListener('backButton', () => { if (!retour()) void AppNative.exitApp(); });
    return () => { void p.then((x) => x.remove()); };
  }, []);
  useEffect(() => (onglet === 'jour' ? undefined : empilerRetour(() => setOnglet('jour'))), [onglet]);
  useEffect(() => { window.scrollTo(0, 0); }, [onglet, tour]);
  useEffect(() => { document.documentElement.dataset.taille = String(etat.taille); }, [etat.taille]);
  useEffect(() => {
    if (!annonce) return;
    const id = setTimeout(() => setAnnonce(null), 6000);
    return () => clearTimeout(id);
  }, [annonce]);

  const plan = useMemo(() => planDe(etat, aujourdhui), [etat, aujourdhui]);

  // Les rappels du téléphone suivent le plan : recalculés à chaque changement, un court instant après.
  const { rappels, suivi } = etat;
  const creneau = etat.profil?.creneau;
  useEffect(() => {
    const id = setTimeout(() => {
      const maintenant = `${isoLocal(new Date())}T${new Date().toTimeString().slice(0, 5)}`;
      void synchroniser(rappels.actif && creneau ? rappelsAProgrammer(plan, suivi, heureDesRappels(rappels, creneau), maintenant) : []);
    }, 800);
    return () => clearTimeout(id);
  }, [plan, suivi, rappels, creneau]);

  if (!etat.introVue || rejouer) {
    return <Intro onFin={() => { setRejouer(false); agir((e) => ({ ...e, introVue: true })); }} />;
  }
  if (!etat.profil) {
    return (
      <Onboarding taille={etat.taille} onTaille={(taille) => agir((e) => ({ ...e, taille }))}
        onTermine={(p) => { agir((e) => enregistrerProfil(e, p, e.objectifMin, aujourdhui)); setOnglet('jour'); setAnnonce('Ton programme est prêt !'); }} />
    );
  }

  // Le paysage suit la course visée : les collines de Rome, puis le lac.
  const courante = plan.find((s) => s.fin >= aujourdhui);
  const vue = semaine ?? courante?.numero ?? plan.length;
  const theme = (onglet === 'programme' ? vue : courante?.numero ?? 99) <= SEMAINE_MARATHON ? 'rome' : 'der';
  const aValider = prochaineAValider(plan, etat.verrouillees, aujourdhui);
  // Appuyer sur un onglet ramène toujours à son premier écran.
  const aller = (o: Onglet) => { setSemaine(null); setExplique(false); setOnglet(o); setTour((n) => n + 1); };

  return (
    <Contexte.Provider value={{ etat, profil: etat.profil, plan, aujourdhui, agir, aller, ouvrirSemaine: (n) => { setSemaine(n); setOnglet('programme'); }, expliquer: () => { aller('menu'); setExplique(true); }, annoncer: setAnnonce }}>
      <div className={`app ${theme}`}>
        <main key={onglet === 'menu' ? tour : onglet} className={onglet}>
          {onglet === 'jour' ? <Aujourdhui aValider={aValider} />
            : onglet === 'programme' ? <Programme key={vue} n={vue} aValider={aValider} onSemaine={setSemaine} />
              : onglet === 'progres' ? <Progres />
                : <Menu onIntro={() => setRejouer(true)} explique={explique} />}
        </main>
        <nav aria-label="Navigation principale">{ONGLETS.map((o) => (
          <button key={o.id} type="button" aria-current={onglet === o.id ? 'page' : undefined} onClick={() => aller(o.id)}><Picto nom={o.picto} taille={30} /><span>{o.nom}</span></button>
        ))}</nav>
        <div className="annonce" role="status">{annonce && <p>{annonce}</p>}</div>
      </div>
    </Contexte.Provider>
  );
}
