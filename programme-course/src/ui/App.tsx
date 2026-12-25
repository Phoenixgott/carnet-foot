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
import { Contexte, empilerRetour, retour } from './contexte';
import { Intro } from './Intro';
import { Onboarding } from './Onboarding';
import { Outils } from './Outils';
import { Progres } from './Progres';
import { DetailSemaine, ListeSemaines } from './Semaines';

const ONGLETS = [
  { id: 'jour', nom: 'Aujourd\'hui', d: 'M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4M12 8.5a3.5 3.5 0 1 0 .01 0' },
  { id: 'semaines', nom: 'Semaines', d: 'M5 6h14v13H5zM5 10h14M9 4v3M15 4v3M9 14h2M13 14h2' },
  { id: 'progres', nom: 'Progrès', d: 'M4 18l5-6 4 3 7-9M15 6h5v5' },
  { id: 'outils', nom: 'Outils', d: 'M12 6v6l4 2M12 4a8 8 0 1 0 .01 0' },
] as const;
type Onglet = (typeof ONGLETS)[number]['id'];

export function App({ initial }: { initial: Etat }) {
  const [etat, setEtat] = useState(initial);
  const [aujourdhui, setAujourdhui] = useState(() => isoLocal(new Date()));
  const [onglet, setOnglet] = useState<Onglet>('jour');
  const [semaine, setSemaine] = useState<number | null>(null);
  const [profilOuvert, setProfilOuvert] = useState(false);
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
  useEffect(() => (semaine === null ? undefined : empilerRetour(() => setSemaine(null))), [semaine]);
  useEffect(() => (profilOuvert ? empilerRetour(() => setProfilOuvert(false)) : undefined), [profilOuvert]);
  useEffect(() => (onglet === 'jour' ? undefined : empilerRetour(() => setOnglet('jour'))), [onglet]);
  useEffect(() => { window.scrollTo(0, 0); }, [onglet, semaine, profilOuvert]);
  useEffect(() => {
    if (!annonce) return;
    const id = setTimeout(() => setAnnonce(null), 3500);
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
  if (!etat.profil || profilOuvert) {
    return (
      <Onboarding profil={etat.profil} objectif={etat.objectifMin}
        {...(etat.profil ? { onAnnuler: () => setProfilOuvert(false) } : {})}
        onTermine={(p, o) => {
          const nouveau = !etat.profil;
          agir((e) => enregistrerProfil(e, p, o, aujourdhui));
          setProfilOuvert(false); setOnglet('jour');
          setAnnonce(nouveau ? 'Ton plan est prêt.' : 'Profil enregistré, les semaines non validées sont recalculées.');
        }} />
    );
  }

  // La couleur suit la course visée : rouge et or pour Rome, bleu pour le lac.
  const courante = plan.find((s) => s.fin >= aujourdhui);
  const theme = (semaine ?? courante?.numero ?? 99) <= SEMAINE_MARATHON ? 'rome' : 'der';
  const aValider = prochaineAValider(plan, etat.verrouillees, aujourdhui);

  return (
    <Contexte.Provider value={{ etat, profil: etat.profil, plan, aujourdhui, agir, ouvrirSemaine: setSemaine, annoncer: setAnnonce }}>
      <div className={`app ${theme}`}>
        <main>
          {semaine !== null ? <DetailSemaine key={semaine} n={semaine} aValider={aValider} onRetour={() => setSemaine(null)} />
            : onglet === 'jour' ? <Aujourdhui aValider={aValider} />
              : onglet === 'semaines' ? <ListeSemaines aValider={aValider} />
                : onglet === 'progres' ? <Progres />
                  : <Outils onProfil={() => setProfilOuvert(true)} onIntro={() => setRejouer(true)} />}
        </main>
        <nav aria-label="Navigation principale">
          {ONGLETS.map((o) => (
            <button key={o.id} type="button" aria-current={onglet === o.id ? 'page' : undefined} onClick={() => { setSemaine(null); setOnglet(o.id); }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={o.d} /></svg>
              {o.nom}
            </button>
          ))}
        </nav>
        <div className="annonce" role="status">{annonce && <p>{annonce}</p>}</div>
      </div>
    </Contexte.Provider>
  );
}
