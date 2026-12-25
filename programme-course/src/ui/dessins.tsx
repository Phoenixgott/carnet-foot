/** Illustrations de l'app : Krikri, ses deux paysages, sa tulipe et les pictogrammes. Tout est vectoriel. */
import type { ReactNode } from 'react';
import type { Sport } from '../moteur/types';

/** Fleur dessinée tige en bas, au point (0,0). */
function Fleur({ x, y, k = 1, feuilles = true }: { x: number; y: number; k?: number; feuilles?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M0 0V-22" stroke="#2E9460" strokeWidth="3" strokeLinecap="round" fill="none" />
      {feuilles && <><path d="M0 -2C-9 -4 -12 -12 -11 -18C-4 -15 0 -9 0 -2Z" fill="#2E9460" /><path d="M0 -4C7 -6 10 -12 9 -17C3 -14 0 -10 0 -4Z" fill="#3FB077" /></>}
      <path d="M-8 -36C-8 -26 -5 -21 0 -21C5 -21 8 -26 8 -36L4 -31L0 -38L-4 -31Z" fill="#D3273E" />
      <path d="M-3.6 -30.5L0 -38L3.6 -30.5C3.4 -25 2 -22 0 -21C-2 -22 -3.4 -25 -3.6 -30.5Z" fill="#F0566B" />
    </g>
  );
}

/** Krikri, tulipe au bandeau. Le point (0,0) est au sol, sous lui. Il mesure environ 100 unités. */
export function Krikri({ x = 0, y = 0, k = 1, allure = 'court' }: { x?: number; y?: number; k?: number; allure?: 'court' | 'courant' | 'bravo' }) {
  const peau = '#F2B98F'; const ombre = '#DD9B70';
  const jambe = (classe: string, c: string, chaussure: string) => (
    <g transform="translate(0 -40)"><g className={`cuisse ${classe}`}>
      <path d="M0 0V17" stroke={c} strokeWidth="9" strokeLinecap="round" />
      <path d="M0 0V8" stroke="#1D3B5C" strokeWidth="12" strokeLinecap="round" />
      <g transform="translate(0 18)"><g className="tibia">
        <path d="M0 0V16" stroke={c} strokeWidth="7.5" strokeLinecap="round" />
        <path d="M0 11V16" stroke="#fff" strokeWidth="7.5" />
        <path d="M-5 15H3C5 17 9 18 11 20C12 22 11 23 9 23H-3C-6 23 -6 18 -5 15Z" fill={chaussure} /><path d="M-4 23.4H10" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </g></g>
    </g></g>
  );
  const bras = (classe: string, c: string) => (
    <g transform="translate(3 -66)"><g className={`bras ${classe}`}>
      <path d="M0 0V12" stroke={c} strokeWidth="7" strokeLinecap="round" />
      <g transform="translate(0 13)"><g className="avant-bras"><path d="M0 0V11" stroke={c} strokeWidth="6.5" strokeLinecap="round" /><circle cy="13" r="4.2" fill={c} /></g></g>
    </g></g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <ellipse cx="2" cy="1" rx="22" ry="3.5" fill="#0D2B24" opacity=".22" />
      <g className={`krikri ${allure}`} fill="none">
        {bras('loin', ombre)}
        {jambe('loin', ombre, '#E0A800')}
        <path d="M0 -42L3.5 -64" stroke="#D3273E" strokeWidth="19" strokeLinecap="round" />
        <path d="M-7 -42L8 -40" stroke="#1D3B5C" strokeWidth="10" strokeLinecap="round" />
        <rect x="0" y="-62" width="13" height="11" rx="1.5" fill="#fff" transform="rotate(9 6 -56)" /><path d="M4.4 -59.5h4M8.6 -59.5l-2 6" stroke="#14312A" strokeWidth="1.6" strokeLinecap="round" transform="rotate(9 6 -56)" />
        {jambe('pres', peau, '#FFC93C')}
        <path d="M5 -74L6 -80" stroke={ombre} strokeWidth="8" strokeLinecap="round" />
        <circle cx="9" cy="-88" r="12" fill={peau} />
        <path d="M-3.5 -88C-5 -99 3 -103 10 -101.5C17 -101 21 -96 20 -92C14 -92.5 8 -93.5 3 -92C1 -89 0 -84 -1 -82C-3 -83 -3.4 -86 -3.5 -88Z" fill="#6E635C" />
        <path d="M-3.4 -91.5C4 -95 14 -95.5 20.8 -91.6" stroke="#fff" strokeWidth="4.2" />
        <path d="M-3 -91C-9 -91 -12 -88 -15 -90M-3 -90C-8 -88 -9 -85 -13 -84" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="15.5" cy="-87" r="1.7" fill="#14312A" /><path d="M20.5 -87C23 -86 23 -83.5 20 -83.5" fill={peau} stroke={ombre} strokeWidth="1" /><path d="M12 -81.5C14 -79 17 -79 18.6 -80.5" stroke="#14312A" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="3" cy="-86" r="2.6" fill={ombre} />
        <g className="fleur"><Fleur x={4} y={-97} k={0.72} feuilles={false} /></g>
        {bras('pres', peau)}
      </g>
    </g>
  );
}

const Pin = ({ x, y, k = 1 }: { x: number; y: number; k?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d="M0 0C1 -18 -1 -30 0 -46M0 -34L-11 -48M0 -30L11 -47" stroke="var(--tronc)" strokeWidth="4" strokeLinecap="round" fill="none" />
    <path d="M-30 -48C-32 -58 -18 -64 -8 -62C0 -70 20 -68 24 -60C34 -58 34 -48 26 -47C10 -44 -16 -44 -30 -48Z" fill="var(--pin)" />
    <path d="M-20 -55C-12 -60 -2 -59 2 -56M8 -60C14 -61 20 -58 22 -55" stroke="var(--pin-clair)" strokeWidth="3" strokeLinecap="round" fill="none" />
  </g>
);

const Cypres = ({ x, y, k = 1 }: { x: number; y: number; k?: number }) => (
  <path transform={`translate(${x} ${y}) scale(${k})`} d="M0 0C-9 0 -9 -20 -6 -34C-4 -46 -1 -54 0 -58C1 -54 4 -46 6 -34C9 -20 9 0 0 0Z" fill="var(--pin)" />
);

/** Le Colisée, avec son enceinte cassée. Largeur 150, posé sur y. */
export function Colisee({ x, y, k = 1 }: { x: number; y: number; k?: number }) {
  const arc = (ax: number, ay: number, w: number, h: number) => `M${ax} ${ay}V${ay - h + w / 2}A${w / 2} ${w / 2} 0 0 1 ${ax + w} ${ay - h + w / 2}V${ay}Z`;
  const rang = (y0: number, x0: number, n: number, w: number, pas: number, h: number) => Array.from({ length: n }, (_, i) => arc(x0 + i * pas, y0, w, h)).join('');
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M0 0V-50C30 -58 118 -58 150 -46V0Z" fill="var(--pierre-ombre)" />
      <path d="M0 0V-82C22 -89 52 -91 82 -89L88 -80L84 -72L94 -64L92 -56L104 -50V0Z" fill="var(--pierre)" />
      <path d="M0 -27C26 -32 70 -33 104 -30M0 -54C24 -60 66 -61 93 -58M0 -76C20 -82 54 -84 83 -82" stroke="var(--pierre-claire)" strokeWidth="2.5" fill="none" />
      <path d={rang(0, 5, 8, 8, 12.4, 21) + rang(-31, 5, 8, 8, 11.6, 19) + rang(-60, 6, 6, 6, 12.4, 12)} fill="var(--arche)" />
      <path d={rang(0, 109, 3, 8, 13, 20) + rang(-29, 110, 3, 7, 12.6, 15)} fill="var(--arche)" opacity=".75" />
    </g>
  );
}

const Dome = ({ x, y, k = 1 }: { x: number; y: number; k?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`} fill="var(--loin)">
    <path d="M-60 0V-14H-22V-24H-17V-32C-17 -46 -8 -53 0 -54C8 -53 17 -46 17 -32V-24H22V-14H64V0Z" /><path d="M-3 -52H3V-60H-3ZM-.8 -60H.8V-68H-.8Z" />
  </g>
);

/** Église à pans de bois, comme autour du lac du Der. */
const Eglise = ({ x, y, k = 1 }: { x: number; y: number; k?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d="M0 0V-22H56V0Z" fill="#FFF6E3" /><path d="M-4 -21L6 -40H50L61 -21Z" fill="#7A5A4C" />
    <path d="M6 0V-21M18 0V-21M30 0V-21M42 0V-21M52 0V-21M0 -11H56M6 0L18 -11M30 -11L18 -21M42 0L30 -11M42 -11L52 -21" stroke="#6B4636" strokeWidth="2" fill="none" />
    <path d="M8 -38V-52H24V-38Z" fill="#FFF6E3" /><path d="M8 -45H24M16 -52V-38" stroke="#6B4636" strokeWidth="2" /><path d="M5 -51L16 -84L27 -51Z" fill="#56697A" />
  </g>
);

const Voilier = ({ x, y, k = 1, c = '#fff' }: { x: number; y: number; k?: number; c?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-1 -4V-34L-17 -6Z" fill="#fff" /><path d="M2 -4V-30L14 -6Z" fill={c} /><path d="M-18 -3H17L11 4H-12Z" fill="#6B4636" /></g>
);

const Grue = ({ x, y, k = 1 }: { x: number; y: number; k?: number }) => (
  <path transform={`translate(${x} ${y}) scale(${k})`} d="M-13 1L-3 0C-4 -5 -9 -9 -13 -10C-6 -10 0 -7 2 -1L13 -4L4 2C3 4 0 4 -3 3Z" fill="var(--oiseau)" />
);

const Roseaux = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`} fill="none" strokeLinecap="round"><path d="M0 0C-1 -14 -4 -24 -8 -32M4 0C5 -16 5 -28 4 -40M8 0C10 -12 14 -22 18 -28" stroke="var(--herbe-ombre)" strokeWidth="2.5" /><path d="M4 -34V-42M-7 -28L-9 -35" stroke="#7A4B2E" strokeWidth="5" /></g>
);

/** Fond de ciel, soleil (ou lune) et nuages. Les couleurs suivent le thème par les variables CSS. */
function Ciel({ id, L, H }: { id: string; L: number; H: number }) {
  return (
    <>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ciel-haut)" /><stop offset=".78" stopColor="var(--ciel-bas)" /></linearGradient></defs>
      <rect width={L} height={H} fill={`url(#${id})`} />
      <circle cx={L * 0.86} cy="58" r="42" fill="var(--soleil)" opacity=".25" /><circle cx={L * 0.86} cy="58" r="27" fill="var(--soleil)" />
      <g fill="var(--nuage)"><path d="M250 92C250 82 262 80 267 84C270 74 288 74 291 84C300 82 306 92 298 95H256C252 95 250 94 250 92Z" /><path d="M18 128C18 121 26 119 30 122C33 114 47 115 49 122C56 121 60 128 54 131H22C19 131 18 130 18 128Z" /></g>
    </>
  );
}

const SOL = 236;
/** Chemin au premier plan, commun aux deux paysages. */
const Chemin = ({ L }: { L: number }) => (
  <>
    <path d={`M0 ${SOL - 6}C${L * 0.3} ${SOL - 14} ${L * 0.65} ${SOL - 2} ${L} ${SOL - 10}V300H0Z`} fill="var(--herbe)" />
    <path d={`M0 ${SOL + 4}H${L}V${SOL + 24}H0Z`} fill="var(--chemin)" /><path d={`M0 ${SOL + 14}H${L}`} stroke="#fff" strokeWidth="2.5" strokeDasharray="14 14" opacity=".8" />
  </>
);
const Arrivee = ({ x }: { x: number }) => (
  <g transform={`translate(${x} ${SOL + 8})`}><path d="M0 0V-62" stroke="var(--mat)" strokeWidth="4" strokeLinecap="round" />
    <path d="M2 -61H36V-37H2Z" fill="#fff" /><path d="M2 -61H10.5V-53H2ZM19 -61H27.5V-53H19ZM10.5 -53H19V-45H10.5ZM27.5 -53H36V-45H27.5ZM2 -45H10.5V-37H2ZM19 -45H27.5V-37H19Z" fill="#14312A" /></g>
);

function DecorRome({ x = 0 }: { x?: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M0 214C50 190 110 196 160 200C230 184 310 190 412 206V300H0Z" fill="var(--loin-pale)" />
      <Dome x={92} y={206} k={0.85} />
      <path d="M170 222V196H188V188H206V200H222V222Z" fill="var(--loin)" />
      <path d="M0 232C80 206 180 218 250 220C320 214 380 218 412 224V300H0Z" fill="var(--herbe-loin)" />
      <Cypres x={196} y={232} k={0.75} /><Cypres x={210} y={234} k={0.95} />
      <Colisee x={236} y={234} k={0.98} />
      <Pin x={34} y={236} k={1.05} /><Pin x={398} y={238} k={0.9} />
    </g>
  );
}
function DecorDer({ x = 0 }: { x?: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <Grue x={196} y={116} k={0.9} /><Grue x={218} y={125} k={0.7} /><Grue x={174} y={126} k={0.7} />
      <path d="M0 184C40 168 66 176 92 170C130 160 160 176 200 168C250 160 300 174 340 166C370 162 396 170 412 168V230H0Z" fill="var(--loin)" />
      <path d="M0 190C60 180 140 188 210 182C290 178 350 188 412 180V230H0Z" fill="var(--herbe-loin)" />
      <Eglise x={262} y={190} k={0.95} />
      <rect y="188" width="412" height="60" fill="var(--eau)" />
      <path d="M20 200H70M110 208H190M240 199H300M330 212H392M40 218H92M200 220H262" stroke="var(--reflet)" strokeWidth="3" strokeLinecap="round" opacity=".85" />
      <Voilier x={70} y={204} k={0.95} c="#FFC93C" /><Voilier x={196} y={198} k={0.62} c="#F0566B" />
      <Roseaux x={16} y={240} /><Roseaux x={382} y={240} />
    </g>
  );
}

/** Bandeau en haut de l'accueil. Krikri avance sur le chemin : part de 0 (début) à 1 (arrivée). */
export function Paysage({ lieu, part }: { lieu: 'rome' | 'der'; part: number }) {
  const x = 40 + Math.min(1, Math.max(0, part)) * 262;
  return (
    <svg className="paysage" viewBox="0 0 412 262" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <Ciel id={`ciel-${lieu}`} L={412} H={262} />
      {lieu === 'rome' ? <DecorRome /> : <DecorDer />}
      <Chemin L={412} /><Arrivee x={352} />
      <Krikri x={x} y={SOL + 15} k={0.78} />
    </svg>
  );
}

/** Le monde de l'intro : Rome, puis le lac, sur trois écrans de large. */
export function Monde() {
  return (
    <svg viewBox="0 0 1236 262" preserveAspectRatio="xMinYMax meet" aria-hidden="true">
      <DecorRome /><g><Pin x={470} y={238} /><Pin x={560} y={240} k={1.2} /><Cypres x={620} y={238} /><Cypres x={640} y={240} k={0.8} />
        <path d="M412 224C520 212 640 214 830 224V300H412Z" fill="var(--herbe-loin)" /><path d="M412 206C520 190 700 184 824 184V230H412Z" fill="var(--loin-pale)" opacity=".6" /></g>
      <DecorDer x={824} /><Chemin L={1236} />
      {[330, 520, 690, 900, 1060].map((x) => <Fleur key={x} x={x} y={SOL + 2} k={1.05} />)}
    </svg>
  );
}
export const CielIntro = () => <svg viewBox="0 0 412 262" preserveAspectRatio="none" aria-hidden="true"><Ciel id="ciel-intro" L={412} H={262} /></svg>;

/** La tulipe qui pousse avec les niveaux : 1 = bulbe, 5 et plus = en fleur, puis un bouquet. */
export function Tulipe({ niveau }: { niveau: number }) {
  const n = Math.min(8, Math.max(1, niveau));
  const haut = [0, 0, 26, 50, 72, 84, 84, 84, 84][n]!;
  const tige = (x: number, h: number, incl: number, ouvert: boolean, bouton: boolean) => (
    <g transform={`translate(${x} 150) rotate(${incl})`}>
      <path d={`M0 0V${-h}`} stroke="#2E9460" strokeWidth="7" strokeLinecap="round" />
      {h > 20 && <path d={`M0 -6C-24 -10 -32 ${-h * 0.5} -30 ${-Math.min(60, h * 0.85)}C-12 ${-h * 0.55} -2 -28 0 -6Z`} fill="#2E9460" />}
      {h > 40 && <path d={`M0 -10C20 -14 28 ${-h * 0.45} 26 ${-h * 0.72}C10 ${-h * 0.5} 2 -30 0 -10Z`} fill="#3FB077" />}
      {ouvert && <g transform={`translate(0 ${-h})`}><path d="M-26 -46C-27 -14 -15 4 0 4C15 4 27 -14 26 -46L13 -30L0 -52L-13 -30Z" fill="#D3273E" /><path d="M-12 -29L0 -52L12 -29C11 -10 6 1 0 4C-6 1 -11 -10 -12 -29Z" fill="#F0566B" /></g>}
      {bouton && <g transform={`translate(0 ${-h})`}><path d="M-13 -14C-13 0 -7 5 0 5C7 5 13 0 13 -14C12 -28 4 -36 0 -40C-4 -36 -12 -28 -13 -14Z" fill="#5BBF86" /><path d="M-6 -20C-5 -30 -2 -36 0 -40C2 -36 5 -30 6 -20C5 -8 3 2 0 5C-3 2 -5 -8 -6 -20Z" fill="#F0566B" /></g>}
    </g>
  );
  return (
    <svg className="tulipe" viewBox="0 0 200 220" aria-hidden="true">
      <circle cx="100" cy="104" r="92" fill="var(--halo)" />
      {n >= 7 && tige(68, 66, -14, true, false)}{n >= 6 && tige(132, 66, 14, true, false)}
      {n >= 2 && tige(100, haut, 0, n >= 5, n === 4)}
      {n === 1 && <path d="M100 152C78 152 74 132 84 122C92 114 98 112 100 98C102 112 108 114 116 122C126 132 122 152 100 152Z" fill="#C98A5B" />}
      <path d="M58 148H142L132 204C131 209 128 212 123 212H77C72 212 69 209 68 204Z" fill="#C4603A" /><rect x="50" y="140" width="100" height="18" rx="6" fill="#DB7A4F" />
      {n === 1 && <path d="M100 141C84 141 80 128 88 120C94 114 98 112 100 98C102 112 106 114 112 120C120 128 116 141 100 141Z" fill="#D9A273" />}
    </svg>
  );
}

const T = ({ children, taille = 28 }: { children: ReactNode; taille?: number }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const plein = { fill: 'currentColor', stroke: 'none' } as const;
const PICTOS = {
  course: <><circle cx="15" cy="4.2" r="2.1" {...plein} /><path d="M7 9.4L10.8 7.4L14 9L16 11.4L19 11.6M12.6 9L10.6 13.6L14 16L13.6 21M10.6 13.6L9 17H5" strokeWidth="2.4" /></>,
  natation: <><circle cx="17.5" cy="7.6" r="2.1" {...plein} /><path d="M6 12.4L11 8L8 5.8M11 8L15 12.4" strokeWidth="2.4" /><path d="M2.5 16C4 14.8 5.6 14.8 7 16S10.4 17.2 12 16S15.400 14.800 17 16S20 17.2 21.500 16M2.500 20C4 18.800 5.600 18.800 7 20S10.400 21.200 12 20S15.400 18.800 17 20S20 21.200 21.500 20" /></>,
  velo: <><circle cx="5.500" cy="16" r="3.900" /><circle cx="18.500" cy="16" r="3.900" /><path d="M5.500 16L9 8.500H15L18.500 16M9 8.500L12.200 16H5.500M12.200 16L15 8.500L14.200 5.800H17M7.400 6.400H10.200" /></>,
  brick: <><circle cx="5" cy="17.500" r="3.100" /><circle cx="14" cy="17.500" r="3.100" /><path d="M5 17.500L7.400 12H11.800L14 17.500M7.400 12L9.600 17.500" /><circle cx="19" cy="3.600" r="1.700" {...plein} /><path d="M14.600 7.600L17 6.400L19.200 8L21.500 8.200M18 6.800L16.900 10L19.200 11.600L19 14.600" /></>,
  repos: <><path d="M3 18.500H21M4 18.500V8M4 14.500H20V18.500M20 14.500V13C20 11.300 18.700 10.500 17.500 10.500H11V14.500" /><circle cx="7.500" cy="11.500" r="1.700" /></>,
  coche: <path d="M4.500 12.800L9.800 18L19.800 6.800" strokeWidth="3" />,
  soleil: <><circle cx="12" cy="12" r="4.400" {...plein} /><path d="M12 2.800V4.800M12 19.200V21.200M2.800 12H4.800M19.200 12H21.200M5.500 5.500L6.900 6.900M17.100 17.100L18.500 18.500M5.500 18.500L6.900 17.100M17.100 6.900L18.500 5.500" /></>,
  calendrier: <><rect x="3.500" y="5" width="17" height="15.500" rx="3" /><path d="M3.500 10H20.500M8 2.800V6.500M16 2.800V6.500" /><path d="M7.500 14.500H10M14 14.500H16.500" strokeWidth="2.600" /></>,
  tulipe: <><path d="M12 21.500V13.500M12 21C8 21 6 18.500 6 15.500C9.500 16 12 18 12 21ZM12 21C16 21 18 18.500 18 15.500C14.500 16 12 18 12 21Z" /><path d="M7.500 3.500C7.500 9.500 9 13 12 13S16.500 9.500 16.500 3.500L14.200 6L12 2.500L9.800 6Z" {...plein} /></>,
  menu: <path d="M4 6.500H20M4 12H20M4 17.500H20" strokeWidth="2.800" />,
  aide: <><circle cx="12" cy="12" r="9.200" /><path d="M9.200 9.400C9.400 6.200 14.900 6.300 14.700 9.700C14.600 11.700 12 11.900 12 14" strokeWidth="2.300" /><circle cx="12" cy="17.300" r="1.300" {...plein} /></>,
  cloche: <><path d="M5.500 17.500C7 15.500 6.500 13 7 10.500C7.500 7.500 9.500 5.500 12 5.500S16.500 7.500 17 10.500C17.500 13 17 15.500 18.500 17.500Z" /><path d="M12 3.200V5.500M10 20.500C10.800 21.500 13.200 21.500 14 20.500" /></>,
  texte: <path d="M2.500 18.500L7.800 5L13 18.500M4.400 14H11.200M14.800 18.500L18.200 10.500L21.500 18.500M16 15.800H20.400" />,
  profil: <><circle cx="12" cy="8" r="4.200" /><path d="M3.800 20.500C4.500 16.500 7.500 14.800 12 14.800S19.500 16.500 20.200 20.500" /></>,
  chrono: <><circle cx="12" cy="13.500" r="7.800" /><path d="M12 9.500V13.500L14.800 15.500M9.500 2.800H14.500M18.300 6.200L19.600 7.500" /></>,
  drapeau: <path d="M5.500 21.500V3.500M5.500 4.500C9 2.500 12 6.500 18.500 4.500V13.500C12 15.500 9 11.500 5.500 13.500" />,
  vague: <path d="M2.500 9C4 7.500 5.600 7.500 7 9S10.400 10.500 12 9S15.400 7.500 17 9S20 10.500 21.500 9M2.500 15.500C4 14 5.600 14 7 15.500S10.400 17 12 15.500S15.400 14 17 15.500S20 17 21.500 15.500" strokeWidth="2.500" />,
  gourde: <><path d="M9 7H15L16.500 10V19C16.500 20.500 15.500 21.500 14 21.500H10C8.500 21.500 7.500 20.500 7.500 19V10ZM10 7V3.500H14V7M7.500 13H16.500" /></>,
  coeur: <path d="M12 20C5 15.500 3 12 3 8.800C3 6 5 4.200 7.300 4.200C9.500 4.200 11.200 5.500 12 7.200C12.800 5.500 14.500 4.200 16.700 4.200C19 4.200 21 6 21 8.800C21 12 19 15.500 12 20Z" />,
  disquette: <><path d="M12 3.500V14.500M7.500 10.500L12 15L16.500 10.500M4 16.500V18.500C4 19.900 5.100 20.500 6.500 20.500H17.500C18.900 20.500 20 19.900 20 18.500V16.500" /></>,
  liste: <path d="M9 6.500H20M9 12H20M9 17.500H20M4.500 6.500H4.600M4.500 12H4.600M4.500 17.500H4.600" strokeWidth="2.600" />,
  gauche: <path d="M15 4.500L7.500 12L15 19.500" strokeWidth="3" />,
  droite: <path d="M9 4.500L16.500 12L9 19.500" strokeWidth="3" />,
  plus: <path d="M12 4.500V19.500M4.500 12H19.500" strokeWidth="3.200" />,
  moins: <path d="M4.500 12H19.500" strokeWidth="3.200" />,
  croix: <path d="M6 6L18 18M18 6L6 18" strokeWidth="2.800" />,
  medaille: <><path d="M8 2.800L10.500 9M16 2.800L13.500 9" /><circle cx="12" cy="14.800" r="6.200" /><path d="M12 11.800L13 13.900L15.200 14.200L13.600 15.700L14 17.900L12 16.900L10 17.900L10.400 15.700L8.800 14.200L11 13.900Z" {...plein} /></>,
} as const satisfies Record<Sport | string, ReactNode>;
export type NomPicto = keyof typeof PICTOS;
export const Picto = ({ nom, taille }: { nom: NomPicto; taille?: number }) => <T {...(taille ? { taille } : {})}>{PICTOS[nom]}</T>;

/** Visages du ressenti, de 1 (très facile) à 5 (très dur). */
export function Visage({ n }: { n: 1 | 2 | 3 | 4 | 5 }) {
  const fond = ['#7CCB92', '#B4D873', '#FFD45E', '#F8A55B', '#EE7A72'][n - 1]!;
  const bouche = ['M9 18C11 25 21 25 23 18Z', 'M10 19C12 23 20 23 22 19', 'M10.500 20.500H21.500', 'M10 22.500C12 18.800 20 18.800 22 22.500', 'M11 23.500C11 17.500 21 17.500 21 23.500Z'][n - 1]!;
  const rempli = n === 1 || n === 5;
  return (
    <svg className="visage" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill={fond} />
      {n === 5 ? <path d="M8.500 11L13 13M23.500 11L19 13" stroke="#14312A" strokeWidth="2.200" strokeLinecap="round" /> : <><circle cx="11" cy="12.500" r="1.900" fill="#14312A" /><circle cx="21" cy="12.500" r="1.900" fill="#14312A" /></>}
      <path d={bouche} fill={rempli ? '#14312A' : 'none'} stroke="#14312A" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
