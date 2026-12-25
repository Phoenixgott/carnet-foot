/** Dessins de l'app : la piste, le coureur, le relief de l'effort et les pictogrammes. Tout est vectoriel. */
import type { ReactNode } from 'react';
import type { Moment } from '../moteur/relief';
import type { Sport } from '../moteur/types';

/** Un membre qui s'affine : long de l, large de 2a en haut et de 2b en bas. */
const membre = (l: number, a: number, b: number, galbe = 0) =>
  `M${-a} 0A${a} ${a} 0 0 1 ${a} 0C${a} ${l * 0.35} ${b} ${l * 0.7} ${b} ${l}A${b} ${b} 0 0 1 ${-b} ${l}C${-b} ${l * 0.75} ${-a - galbe} ${l * 0.5} ${-a} 0Z`;

/** Krikri, en silhouette, une tulipe à la main. Le point (0,0) est au sol, sous lui. Il mesure environ 100 unités. */
export function Krikri({ x = 0, y = 0, k = 1, allure = 'court' }: { x?: number; y?: number; k?: number; allure?: 'court' | 'courant' | 'bravo' }) {
  const jambe = (classe: string) => (
    <g transform="translate(0 -51)"><g className={`cuisse ${classe}`}>
      <path d={membre(24, 5.6, 3.7)} />
      <g transform="translate(0 24)"><g className="tibia">
        <path d={membre(22, 3.7, 2.1, 1.6)} />
        <g transform="translate(0 22)"><g className="pied-krikri"><path d="M-3.4 -1.5C-4.4 1.5 -4 4 -2.6 4.6H9.4C11.6 4.4 11.2 2 9 1.2L2.4 -1.6Z" /></g></g>
      </g></g>
    </g></g>
  );
  const bras = (classe: string, fleur = false) => (
    <g transform="translate(5.500 -78)"><g className={`bras ${classe}`}>
      <path d={membre(15.5, 3.4, 2.4)} />
      <g transform="translate(0 15.500)"><g className="avant-bras">
        <path d={membre(13.5, 2.4, 1.7)} /><circle cy="15" r="2.500" />
        {fleur && <g transform="translate(0 15)"><g className="porte"><Fleur k={0.7} feuilles={false} /></g></g>}
      </g></g>
    </g></g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <g className={`krikri ${allure}`} fill="var(--coureur)">
        {bras('loin', true)}{jambe('loin')}{jambe('pres')}
        <path d="M-6.200 -52C-6.600 -60 -4.500 -66 -3.600 -72C-3 -77 -1 -82 3.500 -83.500C8 -84.500 12.600 -82 12.800 -77C13 -71 9.500 -66 8.200 -61C7.200 -57 7 -54 6 -50C4.500 -46.500 -5.200 -47 -6.200 -52Z" />
        <path d="M1.500 -81C5 -84 6 -88 6.400 -93L14.500 -89C13 -86 12 -83 12.500 -78Z" />
        <path d="M5.300 -93.500C4.500 -100.500 9.500 -104.500 14.500 -103.500C19.500 -102.500 21 -98.500 20.400 -95.500L22 -92.300L20.300 -91.200C20.600 -88 19 -86.200 15.600 -86.600C10.500 -85.800 6 -88 5.300 -93.500Z" />
        <path d="M5.200 -96.500C10 -98.600 15.500 -99 20.700 -97.300" stroke="var(--tulipe)" strokeWidth="2.800" fill="none" />
        <path className="ruban" d="M5.600 -96.600C1.500 -98.500 -1.500 -95.500 -6 -97.500M5.600 -96.200C2 -95.500 0 -92.500 -4 -93" stroke="var(--tulipe)" strokeWidth="1.900" strokeLinecap="round" fill="none" />
        {bras('pres')}
      </g>
    </g>
  );
}

/** Une tulipe, tige en bas, au point (0,0). */
export function Fleur({ x = 0, y = 0, k = 1, feuilles = true, c = 'var(--tulipe)' }: { x?: number; y?: number; k?: number; feuilles?: boolean; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M0 0C-.6 -8 .8 -16 0 -25" stroke="var(--tige)" strokeWidth="2.400" strokeLinecap="round" fill="none" />
      {feuilles && <path d="M0 -1C-7 -5 -9 -13 -7.500 -20C-3.500 -15 -.5 -9 0 -1ZM0 -2C5.500 -5 8 -10 7.500 -16C3.500 -12.500 .5 -8 0 -2Z" fill="var(--tige)" />}
      <path d="M-7.500 -39C-9 -29 -6 -23 0 -23C6 -23 9 -29 7.500 -39C5 -37.500 3 -35.500 2.200 -33.500C1.800 -36.500 .8 -39 0 -40.500C-.8 -39 -1.800 -36.500 -2.200 -33.500C-3 -35.500 -5 -37.500 -7.500 -39Z" fill={c} />
      <path d="M0 -40.500C3.500 -36 4.200 -28 0 -23C-4.200 -28 -3.500 -36 0 -40.500Z" fill="#fff" opacity=".24" />
    </g>
  );
}

/* Rome et le Der à l'horizon : seulement des contours, dans la couleur de la brume. */
const arche = (ax: number, ay: number, w: number, h: number) => `M${ax} ${ay}V${ay - h + w / 2}A${w / 2} ${w / 2} 0 0 1 ${ax + w} ${ay - h + w / 2}V${ay}Z`;
const Rome = () => (
  <g fill="currentColor">
    <path fillRule="evenodd" d={`M250 176V130C262 126 282 125 300 126L303 131L308 135L306 140L313 144V176Z${[0, 1, 2, 3, 4, 5].map((i) => arche(255 + i * 9.4, 172, 5.6, 13) + arche(255 + i * 9, 153, 5.200, 11)).join('')}${[0, 1, 2, 3, 4].map((i) => arche(256 + i * 9, 137, 4, 6)).join('')}`} />
    <path d="M110 178V168H126V161H129V156C129 147 136 142 142 141.500V136H144V141.500C150 142 157 147 157 156V161H160V168H178V178Z" />
    <path d="M206 178L207 156C195 157 194 147 204 145C208 140 221 141 223 146C231 148 230 157 218 156.500L211 157L210 178ZM336 178L337 152C324 153 322 142 333 140C338 134 352 135 355 141C364 143 363 153 350 152.500L341 153L340 178Z" />
    <path d="M188 178C184 178 185 162 188 154C191 162 192 178 188 178ZM196 178C193 178 193.500 167 196 161C198.500 167 199 178 196 178Z" />
  </g>
);
const Der = () => (
  <g fill="currentColor">
    <path d="M292 172V152H300L305 128L310 152H338L344 160V172Z" />
    <path transform="translate(132 -2)" d="M150 104C154 100 158 100 161 103C164 100 168 100 172 103C168 102.500 164 103.500 161 106C158 103.500 154 103 150 104ZM176 96C179 93 182 93 184.500 95.500C187 93 190 93 193 95.500C190 95 187 96 184.500 98C182 96 179 95.500 176 96ZM132 97C135 94 138 94 140.500 96.500C143 94 146 94 149 96.500C146 96 143 97 140.500 99C138 97 135 96.500 132 97Z" />
  </g>
);
const Voile = ({ x, y, k = 1 }: { x: number; y: number; k?: number }) => <path transform={`translate(${x} ${y}) scale(${k})`} d="M-1.500 -5V-36L-15 -7ZM1.500 -5V-30L12 -7ZM-15 -3H14L9 2H-11Z" fill="var(--voile)" />;

/** Le ciel, le soleil et la ville (ou le lac) derrière la piste ; `L` est la largeur, `id` évite les dégradés en double. */
function Matin({ id, L, lieu }: { id: string; L: number; lieu: 'rome' | 'der' }) {
  const brume = (n: number) => <linearGradient id={`${id}-b${n}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={`var(--colline-${n})`} /><stop offset="1" stopColor={`var(--brume-${n})`} /></linearGradient>;
  return (
    <>
      <defs>
        <linearGradient id={`${id}-c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ciel-1)" /><stop offset=".55" stopColor="var(--ciel-2)" /><stop offset="1" stopColor="var(--ciel-3)" /></linearGradient>
        <radialGradient id={`${id}-s`}><stop offset="0" stopColor="var(--soleil)" stopOpacity=".5" /><stop offset=".35" stopColor="var(--soleil)" stopOpacity=".22" /><stop offset="1" stopColor="var(--soleil)" stopOpacity="0" /></radialGradient>
        {brume(1)}{brume(2)}
      </defs>
      <rect width={L} height="300" fill={`url(#${id}-c)`} />
      <circle cx="256" cy="134" r="120" fill={`url(#${id}-s)`} /><circle cx="256" cy="134" r="34" fill="var(--soleil)" />
      <path d="M0 158C36 140 66 146 98 152C138 130 168 134 204 150C246 132 290 128 330 146C356 140 380 142 400 148V240H0Z" fill={`url(#${id}-b1)`} />
      <g style={{ color: 'var(--horizon)' }}>{lieu === 'rome' ? <Rome /> : <Der />}</g>
      {lieu === 'rome'
        ? <path d="M0 184C44 166 92 172 140 178C196 166 252 172 300 176C338 168 372 172 400 178V270H0Z" fill={`url(#${id}-b2)`} />
        : <><path d="M0 172C60 164 120 170 200 168C280 164 340 170 400 166V200H0Z" fill="var(--colline-2)" /><rect y="180" width="400" height="80" fill="var(--eau)" /><path d="M176 190H288M196 199H270M210 208H254M30 196H74M318 204H372M84 212H132" stroke="var(--reflet)" strokeWidth="2.400" strokeLinecap="round" /><Voile x={92} y={196} k={0.9} /><Voile x={332} y={192} k={0.6} /></>}
    </>
  );
}

/* La piste : cinq lignes blanches de plus en plus écartées vers l'avant, légèrement courbes comme dans un virage. */
const LIGNES = [188, 198, 211, 228, 249] as const;
const creux = (y: number) => (y - 150) * 0.09;
/** Hauteur, à l'abscisse x (0 à 400), de la ligne posée en y. */
const surPiste = (y: number, x: number) => y + creux(y) * (1 - x / 200) ** 2;
const arc = (y: number) => `M-2 ${(y + creux(y)).toFixed(1)}Q200 ${(y - creux(y)).toFixed(1)} 402 ${(y + creux(y)).toFixed(1)}`;
const COULOIR = 243; // là où court Krikri, dans le couloir de devant

/** L'arche d'arrivée, noire, en travers de la piste. */
const Arche = ({ x, sol }: { x: number; sol: (y: number) => number }) => (
  <g transform={`translate(${x} 0)`}>
    <path d={`M0 ${sol(186)}L26 ${sol(258)}`} stroke="var(--ligne)" strokeWidth="5" />
    <path d={`M0 ${sol(186)}V118M28 ${sol(258)}V98`} stroke="var(--coureur)" strokeWidth="4" strokeLinecap="round" />
    <path d="M-2 116L30 95V121L-2 137Z" fill="var(--coureur)" /><path d="M-2 131L30 113.500V118L-2 134.500Z" fill="var(--tulipe)" />
  </g>
);

/** Le haut de l'accueil. Krikri avance dans son couloir : part de 0 (début) à 1 (arrivée). */
export function Paysage({ lieu, part }: { lieu: 'rome' | 'der'; part: number }) {
  const x = 62 + Math.min(1, Math.max(0, part)) * 288;
  return (
    <svg className="paysage" viewBox="0 0 400 262" aria-hidden="true">
      <Matin id={`m-${lieu}`} L={400} lieu={lieu} />
      <path d={`${arc(184)}V262H-2Z`} fill="var(--piste)" /><path d={`${arc(249)}V270H-2Z`} fill="var(--bande)" />
      {LIGNES.map((y, i) => <path key={y} d={arc(y)} fill="none" stroke="var(--ligne)" strokeWidth={1.3 + i * 0.5} />)}
      {LIGNES.slice(1).map((y, i) => <text key={y} transform={`translate(${9 + i * 2} ${surPiste(y, 14) - 2.6 - i * 0.7}) skewX(-24) scale(1.250 1)`} fontSize={7 + i * 3.4} className="couloir">{i + 1}</text>)}
      <Arche x={352} sol={(y) => surPiste(y, 366)} />
      <Krikri x={x} y={surPiste(COULOIR, x)} k={0.92} />
    </svg>
  );
}

/** Krikri lève les bras sur la piste, devant le soleil. */
export const Bravo = () => (
  <svg viewBox="0 30 400 220" aria-hidden="true"><Matin id="bravo" L={400} lieu="rome" /><path d={`${arc(184)}V262H-2Z`} fill="var(--piste)" />{LIGNES.map((y, i) => <path key={y} d={arc(y)} fill="none" stroke="var(--ligne)" strokeWidth={1.3 + i * 0.5} />)}<Krikri x={206} y={236} k={1.15} allure="bravo" /></svg>
);

/** Le monde de l'intro : la piste part de Rome et arrive au lac, sur trois écrans de large. */
export function Monde() {
  return (
    <svg viewBox="0 0 1200 262" aria-hidden="true">
      <Matin id="i-rome" L={400} lieu="rome" />
      <g transform="translate(400 0)"><rect x="-1" width="402" height="300" fill="url(#i-rome-c)" /><path d="M0 148C60 128 130 130 190 150C250 130 330 132 400 158V240H0Z" fill="url(#i-rome-b1)" /><path d="M0 178C80 160 160 166 230 176C300 166 360 168 400 172V270H0Z" fill="url(#i-rome-b2)" /></g>
      <g className="der" transform="translate(800 0)"><Matin id="i-der" L={401} lieu="der" /></g>
      <rect y="188" width="1200" height="90" fill="var(--piste)" />
      {LIGNES.map((y, i) => <path key={y} d={`M0 ${y + 2}H1200`} stroke="var(--ligne)" strokeWidth={1.3 + i * 0.5} />)}
      <rect y="252" width="1200" height="20" fill="var(--bande)" />
      <Arche x={1096} sol={(y) => y + 2} />
    </svg>
  );
}

/** Les tulipes de Krikri : une par séance faite, plantées sur la pelouse du stade, les plus récentes devant. */
export function Champ({ sports }: { sports: Sport[] }) {
  const parRang = [15, 12, 9]; // du fond vers l'avant
  const rangs = [{ y: 108, k: 0.62, pas: 25 }, { y: 148, k: 0.86, pas: 32 }, { y: 198, k: 1.2, pas: 43 }];
  // On remplit d'abord devant, puis on sème aussi entre les fleurs quand le champ est plein.
  const place = (i: number) => {
    let n = i; let tour = 0;
    for (;;) {
      for (const r of [2, 1, 0]) { if (n < parRang[r]!) return { r, c: n, tour }; n -= parRang[r]!; }
      tour++;
    }
  };
  const fleurs = sports.map((s, i) => ({ s, ...place(i) })).sort((a, b) => a.r - b.r || b.tour - a.tour);
  const c: Record<Sport, string> = { course: 'var(--tulipe)', velo: 'var(--fleur-velo)', natation: 'var(--fleur-natation)', brick: 'var(--fleur-brick)' };
  const rang = (r: number) => fleurs.filter((f) => f.r === r).map((f, i) => {
    const g = rangs[r]!; const largeur = (parRang[r]! - 1) * g.pas;
    const x = 200 - largeur / 2 + ((Math.floor(parRang[r]! / 2) + f.c * 7) % parRang[r]!) * g.pas + f.tour * g.pas * 0.37 + ((f.c * 5) % 7) - 3;
    return <Fleur key={i} x={x} y={g.y + ((f.c * 3) % 5) * 2.200 - f.tour * 5 + Math.sin(x / 60) * 3} k={g.k * (1 - f.tour * 0.06)} c={c[f.s]} />;
  });
  return (
    <svg className="champ" viewBox="0 0 400 210" aria-hidden="true">
      <Matin id="champ" L={400} lieu="der" />
      <path d="M0 76Q200 62 400 76V210H0Z" fill="var(--piste)" /><path d="M0 76Q200 62 400 76M0 80.500Q200 66.500 400 80.500M0 86Q200 72 400 86M0 92.500Q200 78.500 400 92.500" fill="none" stroke="var(--ligne)" strokeWidth="1.100" />
      <path d="M0 95Q200 81 400 95V210H0Z" fill="var(--pre-1)" />{rang(0)}
      <path d="M0 130Q200 114 400 130V210H0Z" fill="var(--pre-2)" />{rang(1)}
      <path d="M0 174Q200 156 400 174V210H0Z" fill="var(--pre-3)" />{rang(2)}
    </svg>
  );
}

export interface Colline { n: number; min: number; etat: 'passee' | 'courante' | 'a-venir' }
/** Une colline par semaine : sa hauteur est le temps de sport. Le drapeau est la course. */
export function Collines({ semaines, titre }: { semaines: Colline[]; titre: string }) {
  const L = 320; const pas = L / semaines.length; const base = 112;
  const max = Math.max(...semaines.map((s) => s.min), 1);
  const h = (s: Colline) => 10 + (s.min / max) * 72;
  const ici = semaines.findIndex((s) => s.etat === 'courante');
  const milieu = (i: number) => pas * (i + 0.5);
  const drapeau = milieu(semaines.length - 1); const sommet = base - h(semaines.at(-1)!);
  return (
    <svg className="collines" viewBox={`0 0 ${L} 138`} role="img" aria-label={titre}>
      {semaines.map((s, i) => {
        const [c, y, l] = [milieu(i), base - h(s), pas * 1.3];
        return <path key={s.n} className={s.etat} d={`M${Math.max(0, c - l).toFixed(1)} ${base}C${(c - l * 0.45).toFixed(1)} ${base} ${(c - l * 0.4).toFixed(1)} ${y.toFixed(1)} ${c.toFixed(1)} ${y.toFixed(1)}C${(c + l * 0.4).toFixed(1)} ${y.toFixed(1)} ${(c + l * 0.45).toFixed(1)} ${base} ${Math.min(L, c + l).toFixed(1)} ${base}Z`} />;
      })}
      <path d={`M${drapeau} ${sommet}V${sommet - 36}`} stroke="var(--encre)" strokeWidth="2.400" strokeLinecap="round" /><path d={`M${drapeau - 1} ${sommet - 36}C${drapeau - 6} ${sommet - 39} ${drapeau - 11} ${sommet - 33} ${drapeau - 17} ${sommet - 36}V${sommet - 24}C${drapeau - 11} ${sommet - 21} ${drapeau - 6} ${sommet - 27} ${drapeau - 1} ${sommet - 24}Z`} fill="var(--tulipe)" />
      {semaines.map((s, i) => <text key={s.n} className={i === ici ? 'ici' : ''} x={milieu(i)} y="131" textAnchor="middle">{s.n}</text>)}
      {ici >= 0 && <><circle cx={milieu(ici)} cy={base - h(semaines[ici]!) - 9} r="4.500" fill="var(--tulipe)" /><text className="ici" x={Math.min(L - 34, Math.max(34, milieu(ici)))} y={base - h(semaines[ici]!) - 18} textAnchor="middle">Tu es ici</text></>}
    </svg>
  );
}

const HAUTEURS = [8, 24, 50, 66, 84] as const;
/** Le relief d'une séance : devant, la piste tranquille et ses couloirs ; derrière, une colline par effort. Plus c'est haut, plus on force. */
export function Relief({ moments, titre }: { moments: Moment[]; titre: string }) {
  const L = 320; const H = 96; const plat = H - HAUTEURS[1];
  const total = moments.reduce((t, m) => t + m.min, 0);
  let x = 0;
  const pts = moments.map((m) => { const a = x; x += (m.min / total) * L; return { a, b: x, effort: m.effort }; });
  const n = (v: number) => v.toFixed(1);
  const colline = (p: { a: number; b: number; effort: number }) => {
    const [y, l] = [H - HAUTEURS[p.effort as 2]!, p.b - p.a]; const pied = Math.min(20, l * 0.7); const c = p.a + l / 2; const flanc = Math.max(l * 0.62, l / 2 - 10);
    return `M${n(p.a - pied)} ${H + 14}C${n(p.a + l * 0.12)} ${H} ${n(c - flanc * 0.75)} ${y} ${n(c)} ${y}C${n(c + flanc * 0.75)} ${y} ${n(p.b - l * 0.12)} ${H} ${n(p.b + pied)} ${H + 14}Z`;
  };
  // Un virage de piste ; à la nage, l'eau descend pendant les repos au bord du bassin.
  const repos = pts.filter((p) => p.effort === 0);
  let route = `M0 ${H + 4}V${plat}`;
  if (repos.length) {
    for (const p of pts) route += p.effort === 0 ? `Q${n((p.a + p.b) / 2)} ${H + 6} ${n(p.b)} ${plat}` : `Q${n((p.a + p.b) / 2)} ${plat - 6} ${n(p.b)} ${plat}`;
  } else {
    route = `M0 ${H + 4}V${plat + 3}Q${L / 2} ${plat - 9} ${L} ${plat + 3}`;
  }
  // Rien à forcer : pas de ciel vide au-dessus de la route
  const haut = pts.some((p) => p.effort >= 2) ? 0 : plat - 14;
  return (
    <svg className="relief" viewBox={`0 ${haut} ${L} ${H - haut}`} role="img" aria-label={titre}>
      {pts.filter((p) => p.effort >= 2).map((p) => <path key={p.a} d={colline(p)} className="relief-fort" />)}
      <path d={`${route}V${H + 4}Z`} className="relief-doux" />
      {[8, 16].map((dy) => <path key={dy} transform={`translate(0 ${dy})`} d={route.replace(/^M0 [\d.]+V/, 'M0 ')} className="relief-ligne" />)}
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
  chemin: <><path d="M2.500 20L9 10L13 16.200L15.500 12.800L21.500 20Z" /><path d="M9 10V3M9 3.200C10.600 2.400 12 4.200 13.800 3.400V7C12 7.800 10.600 6 9 6.800" /></>,
  interdit: <><circle cx="12" cy="12" r="8.800" /><path d="M6 6L18 18" /></>,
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
  const fond = ['#8CCFB4', '#BFDDA0', '#F6DC8C', '#F5B98A', '#EC8F84'][n - 1]!;
  const bouche = ['M9 18C11 25 21 25 23 18Z', 'M10 19C12 23 20 23 22 19', 'M10.500 20.500H21.500', 'M10 22.500C12 18.800 20 18.800 22 22.500', 'M11 23.500C11 17.500 21 17.500 21 23.500Z'][n - 1]!;
  const rempli = n === 1 || n === 5;
  return (
    <svg className="visage" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill={fond} />
      {n === 5 ? <path d="M8.500 11L13 13M23.500 11L19 13" stroke="#12302E" strokeWidth="2.200" strokeLinecap="round" /> : <><circle cx="11" cy="12.500" r="1.900" fill="#12302E" /><circle cx="21" cy="12.500" r="1.900" fill="#12302E" /></>}
      <path d={bouche} fill={rempli ? '#12302E' : 'none'} stroke="#12302E" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
