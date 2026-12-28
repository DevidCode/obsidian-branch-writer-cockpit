# Branch Writer Cockpit

> English first · Version française plus bas -> [aller à la version française](#francais)

Write, outline, and restructure long-form ideas in **branching cards laid out in columns** — inside a **100% standard, Lineage-compatible Markdown note**.

Lightweight, local-first, bilingual (**English / French**), and built from the ground up for **desktop, tablet, and mobile**.

![Branch Writer Cockpit: 3-column card tree with live Markdown split view and discrete § section chips](docs/demo-branch-writer-cockpit.png)

**Full HD video walkthrough (1 min 35 s):** [Watch on YouTube (English)](https://youtu.be/V-ptz1Z3Vgw) · [Regarder sur YouTube (Français)](https://youtu.be/RhZMLAKCsxM)

## Why Branch Writer Cockpit?

We rarely think in linear paragraphs. Ideas branch out, split, and move around as we draft. Writing in columns lets you **see your whole structure while writing** and drag an entire branch — with all its nested cards — without cut-and-paste.

When you are done, your note is already an ordinary Markdown document ready to read, export, or publish:

- **100% Lineage & Gingko file format compatibility** (`<!--section: 1.2-->`) — notes created in Lineage or Branch Writing open directly here, and vice versa.
- **Byte-for-byte lossless parsing** — opening and saving never pollutes untouched sections or Git history, and markers inside fenced code blocks (```` ``` ```` / `~~~`) are safely ignored.
- **Clean Markdown editor chips (`§ 1.2`)** — in Source and Live Preview modes, raw `<!--section: 1.2-->` HTML comments render as subtle atomic chips so your Markdown note stays clean to read.
- **Live split-view sync & conflict safety** — edit in columns on the left while watching your linear Markdown note on the right; external sync edits are cleanly stitched without losing your active draft.
- **Thoughtful mobile & tablet UX** — dedicated 48 px thumb toolbar, tap-again to edit, explicit Move mode (no accidental scroll drags), and single-column swipe navigation on narrow screens.

## Features

- **Column-based card tree** with active-lineage spotlight and top breadcrumb navigation.
- **Mouse-first & keyboard-first**:
  - Discrete **`+` hover buttons** on desktop (add sibling card below or child card to the right).
  - **Native right-click context menu** on every card (Add, Edit, Split, Merge, Duplicate branch, Focus branch, Fold, Copy/Export branch, Delete).
  - Full keyboard workflow (`Arrow` keys, `Enter`, `Ctrl/Cmd + Arrows` to create, `Ctrl/Cmd + Alt + Arrows` to move entire branches, `Ctrl/Cmd + D` to duplicate, `Ctrl/Cmd + Z` undo/redo).
- **Long-form writing tools**:
  - **Branch Focus / Hoist mode** (`Ctrl/Cmd + Shift + H`): isolate any chapter as column 1 and zoom back out in 1 click from the breadcrumb pill.
  - **Split card at cursor** (`Ctrl/Cmd + Shift + S`) & **Merge with card below** (`Ctrl/Cmd + Shift + J`).
  - **Instant in-tree search** (`Ctrl/Cmd + F`) across all columns with match counter, auto-unfolding, and next/previous jump.
  - **Branch collapse / expand** (`Ctrl/Cmd + Shift + C` or click the `+N` fold pill) to focus on one section.
  - **Live word counter** in the top bar (active card, active branch, and full document).
  - **Live scroll sync** with a side-by-side Markdown pane and subtle **status accent bars** from standard tags (`#draft`, `#review`, `#done`).
- **Convert & export cleanly**: **Convert any existing note** (`Convert active note to branches`), **Export full tree or active branch to a new clean Markdown note**, **Copy clean text**, or **Revert to plain Markdown** anytime.
- **Paste or drop images** directly into cards (saved using Obsidian's attachment settings).
- **Auto-detected English / French UI**, customizable column width, optional card numbers, and a concise What's New summary after updates.

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Arrow keys` | Navigate across cards and columns |
| `Enter` / double-click | Edit active card (`Esc` or `Ctrl/Cmd + Enter` to finish) |
| `Ctrl/Cmd + Down / Up` | New sibling card below / above |
| `Ctrl/Cmd + Right` | New child card |
| `Ctrl/Cmd + Alt + Arrow` | Move card together with its entire branch |
| `Ctrl/Cmd + Shift + S` | Split active card at cursor |
| `Ctrl/Cmd + Shift + J` | Merge with card below |
| `Ctrl/Cmd + Shift + C` | Collapse or expand active branch |
| `Ctrl/Cmd + Shift + H` | Focus / zoom on active branch (hoist) |
| `Ctrl/Cmd + D` | Duplicate active card and its branch |
| `Ctrl/Cmd + F` | Search cards across all columns |
| `Right-click card` | Native context menu (all card & branch actions) |
| `Delete` / `Ctrl/Cmd + Backspace` | Delete card (confirms if nested cards exist) |
| `Ctrl/Cmd + Z` / `Shift + Z` | Undo / Redo |

## Installation

Available via **Obsidian -> Settings -> Community plugins -> Browse -> Branch Writer Cockpit**, or manually from [GitHub Releases](https://github.com/DevidCode/obsidian-branch-writer-cockpit/releases).

## Feedback & Support

- Found a bug or have a feature idea? [Open an issue on GitHub](https://github.com/DevidCode/obsidian-branch-writer-cockpit/issues).
- If Branch Writer Cockpit helps you think and write clearly, you can support development on [Ko-fi](https://ko-fi.com/devidcode).

## License

[MIT](LICENSE) © DevidCode

---

<a id="francais"></a>

# Branch Writer Cockpit — Français

> La version anglaise est en haut de ce fichier -> [go to English version](#branch-writer-cockpit)

Écrivez, structurez et réorganisez vos idées en **cartes disposées en colonnes**, directement dans une **note Markdown ordinaire compatible Lineage / Gingko**.

Léger, 100 % local, bilingue (**Français / Anglais**), pensé autant pour l'**ordinateur** que pour le **téléphone et la tablette**.

**Vidéo de démonstration Full HD (1 min 20 s) :** [Regarder sur YouTube (Français)](https://youtu.be/RhZMLAKCsxM) · [Watch on YouTube (English)](https://youtu.be/V-ptz1Z3Vgw)

## Points forts

- **Format compatible Lineage sans perte octet pour octet** (`<!--section: 1.2-->`), en ignorant les marqueurs dans les blocs de code.
- **Pastilles discrètes `§ 1.2` dans l'éditeur Markdown** : vos commentaires de section ne polluent plus la lecture en mode source ni en aperçu en direct.
- **Outils d'écriture longue** : boutons discrets `+` au survol, **menu contextuel clic droit**, **mode Focus / Zoom sur une branche** (`Ctrl/Cmd + Maj + H`), **duplication de branche** (`Ctrl/Cmd + D`), scission au curseur (`Ctrl/Cmd + Maj + S`), fusion (`Ctrl/Cmd + Maj + J`), recherche instantanée (`Ctrl/Cmd + F`), pliage (`+N`), compteur de mots en direct et **barres d'état discrètes** via les tags standards (`#draft`, `#review`, `#done`).
- **Synchronisation et export** : défilement synchronisé avec le fichier Markdown ouvert à droite, export en 1 clic de la note entière ou d'une branche vers une nouvelle note Markdown propre, et recousage sécurisé en cas de modification simultanée sur un autre appareil.
- **Vraie ergonomie mobile & tablette** : barre d'outils 48 px sous le pouce, mode Déplacer explicite et navigation par colonnes sur petit écran.

## Soutien

Soutenir le développement sur [Ko-fi](https://ko-fi.com/devidcode) · [Licence MIT](LICENSE) © DevidCode
