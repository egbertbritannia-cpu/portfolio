import '@fontsource/inter-tight/300.css';
import '@fontsource/inter-tight/400.css';
import '@fontsource/inter-tight/500.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import './portfolio/portfolio-styles.css';

import { BlocksBluePortfolioApp } from './portfolio/portfolio-app.js';

const rootEl = document.getElementById('app');
if (rootEl) {
  new BlocksBluePortfolioApp(rootEl);
  rootEl.dataset.ready = 'true';
}
