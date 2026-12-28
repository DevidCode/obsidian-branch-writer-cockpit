import { ResolvedLang } from './i18n'

export interface ReleaseNoteContent {
	benefits: string[]
	howTo: string[]
	summary: string[]
}

const NOTES: Record<string, { en: ReleaseNoteContent; fr: ReleaseNoteContent }> = {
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
	const entry = NOTES[version]
	if (!entry) return null
	return lang === 'fr' ? entry.fr : entry.en
}
