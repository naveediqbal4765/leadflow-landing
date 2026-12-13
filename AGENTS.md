# MedGuide

MedGuide is an academic retrieval-augmented generation (RAG) prototype for general medicine information. It is designed to retrieve relevant source material and cite it in plain-language answers. The landing page should show what MedGuide is, who it serves, and how it works within five seconds. Its intended audience includes patients, caregivers, pharmacy and nursing students, and community health workers.

## Stack

- Vite with the vanilla JavaScript template, semantic HTML, and Tailwind CSS v4 via `@tailwindcss/vite`
- Fontsource Inter Variable as the temporary font
- Prettier for formatting, ESLint for JavaScript, and html-validate for `index.html`

## Commands

| Command                | Purpose                           |
| ---------------------- | --------------------------------- |
| `npm install`          | Install dependencies              |
| `npm run dev`          | Start the development server      |
| `npm run lint`         | Lint JavaScript and validate HTML |
| `npm run format`       | Format project files              |
| `npm run format:check` | Check formatting                  |
| `npm run build`        | Build the production site         |
| `npm run preview`      | Preview the production build      |
| `npm run check`        | Run lint, then build              |

## MCP servers

- Playwright is used to visit the reference page and test MedGuide in a real browser. Take screenshots at several viewport widths, test hover and scroll behavior, and check for console errors.
- Context7 is used to look up current Vite, Tailwind CSS v4, and web API documentation before writing code.

## Coding conventions

- Keep all nine sections in `index.html`, with one `<section id="...">` per section in this order: navbar, hero, features, how it works, testimonials, pricing, FAQ, email CTA, and footer.
- Write all page text directly in `index.html`.
- Put interactions in `src/main.js`. Use plain DOM APIs and small functions. Add a plain-English comment above each function so a beginner can follow it.
- Define design tokens only in the `@theme` block in `src/style.css`. Use token-based classes and avoid inline hex colors.
- Use semantic HTML and mobile-first layouts. Provide meaningful labels, visible focus, and keyboard access for controls.
- Use plain HTML, Tailwind, and vanilla JavaScript. No frameworks or TypeScript.

## Definition of Done

- `npm run check` passes.
- The browser console shows no errors.
- The page is responsive at 360 px, 768 px, and 1280 px.
- All nine sections are present in page order.
- A visible disclaimer explains that MedGuide provides general information for educational purposes. Diagnosis, prescribing, and clinical advice are outside its scope.
- All claims are supportable. Features, testimonials, pricing, and evaluation results are presented honestly.
- The QA reviewer has signed off.
