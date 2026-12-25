/** « Mon programme expliqué » : le but, les rendez-vous de la semaine, les semaines, le vélo et la piscine, les questions. */
import { CONFIG } from '../config';
import { SEMAINES } from '../moteur/calendrier';
import { allureFacile, allureMarathon, formatAllure } from '../moteur/allures';
import { tempsClair } from '../moteur/clair';
import { butDeLaSemaine } from '../moteur/pourquoi';
import { duree, souder } from './composants';
import { useApp } from './contexte';
import { type NomPicto, Picto } from './dessins';

const Point = ({ picto, titre, children }: { picto: NomPicto; titre: string; children: string }) => (
  <li><span className="rond"><Picto nom={picto} /></span><p><b>{titre}</b>{children}</p></li>
);

export function Explique() {
  const { etat, plan } = useApp();
  const but = etat.objectifMin;
  const parKm = souder(tempsClair(formatAllure(allureMarathon(but))));
  const facile = allureFacile(but);
  const rome = plan.filter((s) => s.phase === 'A');
  const longues = rome.map((s) => ({ n: s.numero, min: s.seances.find((x) => x.type === 'longue')?.dureeMin ?? 0 })).filter((x) => x.min > 0);
  const pic = longues.reduce((a, b) => (b.min > a.min ? b : a), longues[0] ?? { n: 0, min: 1 });
  const trente = Math.round((30 * facile) / 300) * 5;
  const { velo, natation } = etat.profil!;
  const croisee = velo.materiel !== 'aucun' && natation.piscine ? 'Le vélo ou la piscine' : natation.piscine ? 'La piscine' : velo.materiel !== 'aucun' ? 'Le vélo' : null;
  return (
    <div className="explique">
      <p>Ton but : finir Rome en <b>{duree(but)}</b>. Il faut courir chaque kilomètre en <b>{parKm}</b>, pendant 42 km.</p>
      <p>Pour construire ton programme, j'ai comparé huit programmes trouvés sur internet pour courir en 4 h 15. J'ai gardé ce qu'ils ont en commun.</p>

      <section className="carte"><h2>Tes rendez-vous de la semaine</h2>
        <ul className="temps">
          <li><span className="rond sport-course"><Picto nom="chemin" /></span><p><b>La longue course</b><small>La plus importante. Elle apprend à ton corps à tenir longtemps, et à finir au rythme de Rome.</small></p></li>
          <li><span className="rond sport-course"><Picto nom="chrono" /></span><p><b>La course plus rapide</b><small>Des petits morceaux un peu plus vite. Ensuite, le rythme de Rome te paraît plus facile.</small></p></li>
          <li><span className="rond sport-course"><Picto nom="course" /></span><p><b>Le footing tranquille</b><small>Il construit l'endurance sans te fatiguer.</small></p></li>
          {croisee && <li><span className={`rond sport-${velo.materiel === 'aucun' ? 'natation' : 'velo'}`}><Picto nom={velo.materiel === 'aucun' ? 'natation' : 'velo'} /></span><p><b>{croisee}</b><small>Ton cœur travaille, sans les chocs de la course à pied.</small></p></li>}
        </ul>
      </section>

      <section className="carte"><h2>À quoi sert chaque semaine</h2>
        <p>La barre montre la durée de ta longue course.</p>
        <ol className="etapes sport-course">{SEMAINES.filter((s) => s.phase === 'A').map((s) => {
          const b = butDeLaSemaine(s.numero);
          const longue = longues.find((x) => x.n === s.numero);
          return (
            <li key={s.numero}><b>{b.titre}</b><small>{souder(b.texte)}</small>
              {longue && <span className={`barre ${s.numero === pic.n ? 'fort' : ''}`}><i style={{ width: `${(longue.min / pic.min) * 62}%` }} /><b>{duree(longue.min)}</b></span>}
            </li>
          );
        })}</ol>
        <p>Ta plus longue course tombe la semaine {pic.n}. Cinq programmes sur les huit comparés gardent eux aussi trois semaines ou plus pour récupérer avant le marathon.</p>
      </section>

      <section className="carte"><h2>Vélo ou piscine, quand oui ?</h2>
        <ul className="oui-non">
          <Point picto="coche" titre="La piscine, après une longue course">L'eau porte ton corps. Tes jambes se reposent en bougeant.</Point>
          <Point picto="coche" titre="Le vélo, au milieu de la semaine">Il remplace un footing : même effort, sans les chocs. Il est loin de la longue course.</Point>
          <Point picto="coche" titre="Toujours tranquillement">Tu dois pouvoir parler. Si tu forces, tu seras fatigué pour courir.</Point>
        </ul>
      </section>
      <section className="carte"><h2>Vélo ou piscine, quand non ?</h2>
        <ul className="oui-non non">
          <Point picto="croix" titre="Le vélo juste avant une grosse séance">Pas la veille de la longue course, ni de la course plus rapide : tes jambes doivent être fraîches.</Point>
          <Point picto="croix" titre="À la place de la longue course">Pour courir longtemps, il faut courir longtemps. Rien ne la remplace.</Point>
          <Point picto="croix" titre="Les deux dernières semaines avant Rome">Quand on se repose, on garde la course à pied et on enlève le reste.</Point>
          <Point picto="croix" titre="Quand tu as mal">Arrête-toi. Si la douleur dure plus de deux jours, va voir un médecin.</Point>
        </ul>
      </section>

      <section className="carte"><h2>Tes questions</h2>
        <div>
          <details><summary>Le vélo et la piscine font-ils vraiment progresser ?</summary><p>Un peu. Ils te font travailler plus, sans abîmer tes jambes. Mais courir reste ce qui prépare le mieux à courir. C'est pour ça qu'il n'y en a qu'une fois par semaine.</p></details>
          <details><summary>Pourquoi courir si lentement ?</summary><p>Un marathon, c'est surtout de l'endurance. Elle se construit doucement, à {tempsClair(formatAllure(facile))} par km environ. Si tu cours plus vite, tu te fatigues plus, sans tenir plus longtemps.</p></details>
          <details><summary>Pourquoi ne pas courir 30 km avant Rome ?</summary><p>À ta vitesse tranquille, il faudrait {duree(trente)}. Tu mettrais trop de temps à t'en remettre. La plupart des programmes comparés s'arrêtent entre 2 heures et 2 h 30.</p></details>
          <details><summary>J'ai raté une séance, que faire ?</summary><p>Rien. Ne la rattrape pas et ne double pas la suivante. Si tu dois choisir, garde la longue course.</p></details>
          <details><summary>Est-ce que je vais y arriver ?</summary><p>Personne ne peut le promettre. Le programme suppose que tu cours déjà {duree(CONFIG.programme.departLongueMin)} sans t'arrêter. Si le rythme de Rome te paraît très dur en février, choisis un but un peu plus lent dans « Mon but et mon profil ».</p></details>
        </div>
      </section>

      <section className="carte"><h2>Et après Rome ?</h2><p>Deux semaines de repos, puis douze semaines vers le lac du Der. Le vélo devient le sport principal, la natation revient deux fois par semaine, et tu cours moins. Le but est de finir, sans forcer.</p></section>

      <details className="carte"><summary>D'où viennent ces conseils ?</summary>
        <p><b>Programmes pour 4 h 15 :</b> Lepape-Info, running.life, Chti Sportif, PacePlotter, Prépa-physique, Sprint Running, RunMotion et RunDreamAchieve.</p>
        <p><b>Vélo et piscine :</b> RunnersConnect, MarathonGuide, Hal Higdon, la méthode FIRST, marathons.com et U-Trail.</p>
        <p className="note">Ce sont surtout des sites d'entraîneurs. Ces conseils ne remplacent pas l'avis de ton médecin.</p>
      </details>
    </div>
  );
}
