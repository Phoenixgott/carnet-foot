import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-800.css';
import './ui/style.css';
import { createRoot } from 'react-dom/client';
import { NOM_APP } from './config';
import { charger } from './stockage';
import { App } from './ui/App';

document.title = NOM_APP;
void charger().then((etat) => createRoot(document.getElementById('racine')!).render(<App initial={etat} />));
