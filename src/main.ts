import '@fontsource/inter-tight/300.css';
import '@fontsource/inter-tight/400.css';
import '@fontsource/inter-tight/500.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import './portfolio/portfolio-styles.css';

import { BlocksBluePortfolioApp } from './portfolio/portfolio-app.js';

export function bootstrapPortfolio(root: HTMLElement): BlocksBluePortfolioApp {
  const app = new BlocksBluePortfolioApp(root);
  root.dataset.ready = 'true';
  return app;
}

const rootEl = typeof document !== 'undefined' ? document.getElementById('app') : null;
if (rootEl) {
  bootstrapPortfolio(rootEl);
}
