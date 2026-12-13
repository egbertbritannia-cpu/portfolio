# Personal portfolio

The production site is the Blocks Blue application in `portfolioo/`. Vercel builds its static output and serves it at the domain root.

```sh
npm --prefix portfolioo ci
npm --prefix portfolioo run dev
npm --prefix portfolioo run check
npm --prefix portfolioo run build
```

The profile, projects, experience, and skills are defined in `portfolioo/src/portfolio/profile-content.ts`. The portrait and downloadable résumé are in `portfolioo/public/`.
