import { ResolvedLang } from './i18n'

export interface ReleaseNoteContent {
	benefits: string[]
	howTo: string[]
	summary: string[]
}

const NOTES: Record<string, { en: ReleaseNoteContent; fr: ReleaseNoteContent }> = {
	'1.1.0': {
		en: {
			benefits: [
				'Stay completely focused inside large drafts: zoom into any single chapter or branch so it becomes column 1, without losing your place in the full note.',
				'Work effortlessly with the mouse or keyboard thanks to a native right-click context menu on every card, one-click branch duplication, and direct export to a clean Markdown note.',
				'Watch your side-by-side Markdown editor scroll automatically to the card you select, and spot chapter progress at a glance using standard Markdown tags (#draft, #review, #done).',
			],
			howTo: [
				'Right-click any card to access all actions (Add, Edit, Split, Merge, Duplicate branch, Focus branch, Fold, Copy/Export branch, Delete).',
				'Press Ctrl/Cmd + Shift + H (or choose "Focus on branch" in the context menu) to hoist the active branch; click the Focus badge in the top breadcrumb bar to zoom back out.',
				'Run "Export clean Markdown note" or "Export active branch to a new note" from the command palette (or right-click menu) to generate a publish-ready file with zero section markers.',
				'Open the Markdown file to the right to see live scroll synchronization, and add #draft, #review, or #done inside any card to display a subtle color-coded progress bar.',
			],
			summary: [
				'Branch Focus / Hoist mode (Ctrl/Cmd + Shift + H) with one-click breadcrumb exit',
				'Native right-click context menu on every card + duplicate card/branch (Ctrl/Cmd + D)',
				'Export full note or active branch to a clean, marker-free Markdown note',
				'Live scroll synchronization with a side-by-side Markdown editor pane',
				'Subtle card status accent bars driven by standard Markdown tags (#draft, #review, #done)',
			],
		},
		fr: {
			benefits: [
				'Gardez une concentration totale dans les longs textes : zoomez sur un seul chapitre ou une sous-branche pour qu\'elle devienne la colonne 1, sans rien déplacer dans votre note.',
				'Travaillez aussi facilement à la souris qu\'au clavier grâce au menu contextuel (clic droit) sur chaque carte, à la duplication de branche et à l\'export direct en nouvelle note Markdown propre.',
				'Suivez instantanément votre position dans l\'éditeur Markdown ouvert à droite grâce au défilement synchronisé, et repérez l\'avancement de chaque carte par ses tags standards (#draft, #review, #done).',
			],
			howTo: [
				'Faites un clic droit sur n\'importe quelle carte pour accéder à toutes les actions (Ajouter, Modifier, Scinder, Fusionner, Dupliquer la branche, Zoomer, Plier, Copier/Exporter la branche, Supprimer).',
				'Appuyez sur Ctrl/Cmd + Maj + H (ou « Zoomer sur cette branche » au clic droit) pour isoler une branche ; cliquez sur la pastille Focus dans le fil d\'Ariane pour revenir à l\'arbre entier.',
				'Lancez « Exporter en nouvelle note Markdown propre » ou « Exporter la branche active en nouvelle note » depuis la palette ou le clic droit pour obtenir un fichier prêt à publier sans marqueurs.',
				'Ouvrez le fichier Markdown à droite pour profiter du défilement synchronisé, et ajoutez #draft (#brouillon), #review (#relecture) ou #done (#fini) dans vos cartes pour afficher leur état en un coup d\'œil.',
			],
			summary: [
				'Mode Focus / Zoom sur une branche (Ctrl/Cmd + Maj + H) avec sortie en 1 clic dans le fil d\'Ariane',
				'Menu contextuel natif au clic droit sur chaque carte + duplication de carte/branche (Ctrl/Cmd + D)',
				'Export de toute la note ou de la branche active vers une nouvelle note Markdown sans marqueurs',
				'Synchronisation automatique du défilement avec l\'éditeur Markdown ouvert à côté',
				'Indicateur visuel d\'avancement basé sur les tags Markdown standards (#draft, #review, #done)',
			],
		},
	},
	'1.0.0': {
		en: {
			benefits: [
				'Outline and draft long articles, scripts, or books visually in columns — while keeping a 100% standard, Lineage-compatible Markdown note as your single source of truth.',
				'Reorganize entire sections in one drag or keystroke without cut-and-paste, and focus on one branch at a time with instant search, card splitting, branch folding, and live word counts.',
				'Works smoothly on desktop, tablet, and phone with a dedicated thumb-friendly toolbar, clean Markdown marker chips (§ 1.2), and zero lock-in.',
			],
			howTo: [
				'Click the Branch Writer Cockpit ribbon icon (or run "New branch note") to start writing right away, or run "Convert active note to branches" on any existing note.',
				'Hover the active card on desktop to click the discrete "+" buttons (below or child), or use Ctrl/Cmd + Arrows for fast keyboard drafting.',
				'Press Ctrl/Cmd + Shift + S while editing to split a long card at the cursor, Ctrl/Cmd + F to search across all columns, or click the fold pill to collapse a branch.',
				'Click "Open Markdown file to the right" in the pane header to watch your linear document update live alongside your tree.',
			],
			summary: [
				'Rebranded as Branch Writer Cockpit with auto-detected English & French interface',
				'Desktop hover quick-add "+" buttons (add sibling below / add child card)',
				'Split card at cursor (Ctrl/Cmd + Shift + S) and instant in-tree search bar (Ctrl/Cmd + F)',
				'Live word counter (active card, branch, and total) + branch collapse/expand (+N badge)',
				'Fixed parser to ignore section markers inside fenced code blocks (``` / ~~~)',
				'Full Obsidian 2026 review compliance and verified GitHub build provenance attestations',
			],
		},
		fr: {
			benefits: [
				'Structurez et rédigez vos articles, scripts ou livres en colonnes visuelles, tout en conservant une note Markdown 100 % standard et compatible Lineage.',
				'Réorganisez des branches entières sans couper-coller, et restez concentré dans les longs documents grâce à la recherche instantanée, au découpage de carte, au pliage de branche et au compteur de mots.',
				'Pensé autant pour l\'ordinateur que pour le téléphone et la tablette, avec barre tactile sous le pouce, pastilles discrètes « § 1.2 » dans l\'éditeur et zéro enfermement.',
			],
			howTo: [
				'Cliquez sur l\'icône de branche dans le ruban (ou lancez « Nouvelle note en branches »), ou transformez une note existante avec « Convertir la note en branches ».',
				'Sur ordinateur, survolez la carte active pour utiliser les boutons discrets « + » (dessous ou fille), ou enchaînez au clavier avec Ctrl/Cmd + Flèches.',
				'Appuyez sur Ctrl/Cmd + Maj + S en édition pour scinder une carte au curseur, Ctrl/Cmd + F pour chercher dans tout l\'arbre, ou cliquez sur la pastille de pliage pour replier une branche.',
				'Cliquez sur « Ouvrir le fichier Markdown à droite » pour suivre votre texte linéaire en direct à côté des colonnes.',
			],
			summary: [
				'Nouveau nom Branch Writer Cockpit et interface bilingue automatique FR / EN',
				'Boutons discrets « + » au survol sur ordinateur (carte dessous / carte fille)',
				'Scinder une carte au curseur (Ctrl/Cmd + Maj + S) et recherche instantanée (Ctrl/Cmd + F)',
				'Compteur de mots en direct (carte, branche, total) et pliage/dépliage de branche (+N)',
				'Correction du parseur : les marqueurs dans les blocs de code (``` / ~~~) sont ignorés',
				'Conformité complète revue Obsidian 2026 et attestations GitHub vérifiées',
			],
		},
	},
}

export function getReleaseNote(version: string, lang: ResolvedLang): ReleaseNoteContent | null {
	const entry = NOTES[version] ?? NOTES['1.1.0']
	if (!entry) return null
	return lang === 'fr' ? entry.fr : entry.en
}
