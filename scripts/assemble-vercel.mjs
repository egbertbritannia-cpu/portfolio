import { cp, mkdir } from 'node:fs/promises';

const output = new URL('../dist/', import.meta.url);
await mkdir(output, { recursive: true });
await cp(new URL('../frontend/dist/', import.meta.url), output, { recursive: true });
await cp(new URL('../portfolioo/dist/', import.meta.url), new URL('portfolioo/', output), { recursive: true });
await cp(new URL('../personal-portfolio/out/', import.meta.url), new URL('personal/', output), { recursive: true });
