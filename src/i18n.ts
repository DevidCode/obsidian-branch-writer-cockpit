import { getLanguage } from 'obsidian'

export type LangSetting = 'auto' | 'en' | 'fr'
export type ResolvedLang = 'en' | 'fr'

export function resolveLanguage(setting: LangSetting): ResolvedLang {
	if (setting === 'en' || setting === 'fr') return setting
	const appLang = (getLanguage() || 'en').toLowerCase()
	return appLang.startsWith('fr') ? 'fr' : 'en'
}

export interface Strings {
	pluginName: string
	untitledNote: string
	ribbonNewNote: string
	actionViewFile: string
	actionOpenRight: string
	actionViewBranches: string
	actionSearch: string
	cmdNewNote: string
	cmdToggle: string
	cmdOpenRight: string
	cmdConvert: string
	cmdCopyClean: string
	cmdRevert: string
	cmdSearch: string
	cmdSplit: string
	cmdToggleCollapse: string
	cmdToggleFocus: string
	cmdDuplicate: string
	cmdExportClean: string
	cmdExportBranch: string
	noticeConverted: string
	noticeCopied: string
	noticeBranchCopied: string
	noticeExported: (path: string) => string
	noticeReverted: string
	noticeConflict: string
	noticeImagesAdded: (n: number) => string
	confirmDelete: (n: number) => string
	confirmRevert: string
	btnDelete: string
	btnRevert: string
	btnCancel: string
	emptyHintTouch: string
	emptyHintDesktop: string
	addBelowTooltip: string
	addChildTooltip: string
	collapseTooltip: (n: number) => string
	expandTooltip: (n: number) => string
	focusBadge: (num: string) => string
	focusExit: string
	focusRoot: string
	menuAddBelow: string
	menuAddAbove: string
	menuAddChild: string
	menuEdit: string
	menuSplit: string
	menuMerge: string
	menuDuplicate: string
	menuFocus: string
	menuExitFocus: string
	menuCollapse: string
	menuExpand: string
	menuCopyBranch: string
	menuExportBranch: string
	menuDelete: string
	searchPlaceholder: string
	searchNoMatches: string
	searchMatches: (cur: number, total: number) => string
	wordsCard: (n: number) => string
	wordsBranch: (n: number) => string
	wordsTotal: (n: number) => string
	touchDone: string
	touchBelow: string
	touchAbove: string
	touchChild: string
	touchSplit: string
	touchWrite: string
	touchMove: string
	touchDelete: string
	touchUndo: string
	touchUp: string
	touchDown: string
	touchOut: string
	touchIn: string
	touchFinish: string
	markerAria: (num: string) => string
	setLanguageName: string
	setLanguageDesc: string
	setLangAuto: string
	setColWidthName: string
	setColWidthDesc: string
	setNumbersName: string
	setNumbersDesc: string
	setWordCountName: string
	setWordCountDesc: string
	setHideMarkersName: string
	setHideMarkersDesc: string
	setAutoOpenName: string
	setAutoOpenDesc: string
	setSyncScrollName: string
	setSyncScrollDesc: string
	setStatusTagsName: string
	setStatusTagsDesc: string
	setTouchName: string
	setTouchDesc: string
	setTouchAuto: string
	setTouchAlways: string
	setTouchNever: string
	setReleaseNotesName: string
	setReleaseNotesDesc: string
	setShortcutsHeading: string
	setShortcutsList: string[]
	setTouchHeading: string
	setTouchList: string[]
	whatsNewTitle: (v: string) => string
	whatsNewBenefits: string
	whatsNewHowTo: string
	whatsNewSummary: string
	whatsNewToggle: string
	whatsNewFeedback: string
	whatsNewSupport: string
	whatsNewClose: string
}

const EN: Strings = {
	pluginName: 'Branch Writer Cockpit',
	untitledNote: 'Untitled in branches',
	ribbonNewNote: 'New branch note',
	actionViewFile: 'View Markdown file',
	actionOpenRight: 'Open Markdown file to the right',
	actionViewBranches: 'Open in Branch Writer Cockpit',
	actionSearch: 'Search in tree (Ctrl/Cmd+F)',
	cmdNewNote: 'New branch note',
	cmdToggle: 'Toggle between cards and Markdown file',
	cmdOpenRight: 'Open Markdown file to the right',
	cmdConvert: 'Convert active note to branches (headings build the tree)',
	cmdCopyClean: 'Copy clean text without section markers',
	cmdRevert: 'Revert to plain Markdown note (remove markers)',
	cmdSearch: 'Search cards in active tree',
	cmdSplit: 'Split active card at cursor',
	cmdToggleCollapse: 'Collapse or expand active branch',
	cmdToggleFocus: 'Focus / zoom on active branch',
	cmdDuplicate: 'Duplicate active card and its branch',
	cmdExportClean: 'Export clean Markdown note (full tree)',
	cmdExportBranch: 'Export active branch to a new Markdown note',
	noticeConverted: 'Note converted to cards. Text is unchanged; section markers were added.',
	noticeCopied: 'Clean text copied without section markers.',
	noticeBranchCopied: 'Branch text copied without section markers.',
	noticeExported: (path) => `Clean note exported: ${path}`,
	noticeReverted: 'Note reverted to a standard Markdown file.',
	noticeConflict: 'The note changed externally while you were editing this card. Your draft was copied to the clipboard.',
	noticeImagesAdded: (n) => (n > 1 ? `${n} images added` : 'Image added'),
	confirmDelete: (n) => `Delete this card and its ${n} nested card(s)?`,
	confirmRevert: 'Remove section markers from this note? All text stays intact; card tree structure will be removed.',
	btnDelete: 'Delete',
	btnRevert: 'Remove markers',
	btnCancel: 'Cancel',
	emptyHintTouch: 'Empty note — tap "Below" to write the first card.',
	emptyHintDesktop: 'Empty note — press Enter to write the first card.',
	addBelowTooltip: 'Add card below (Ctrl/Cmd + Down)',
	addChildTooltip: 'Add child card (Ctrl/Cmd + Right)',
	collapseTooltip: (n) => `Collapse branch (${n} nested)`,
	expandTooltip: (n) => `Expand branch (+${n} hidden)`,
	focusBadge: (num) => `Focus § ${num}`,
	focusExit: 'Exit focus',
	focusRoot: 'All cards',
	menuAddBelow: 'Add card below',
	menuAddAbove: 'Add card above',
	menuAddChild: 'Add child card',
	menuEdit: 'Edit card',
	menuSplit: 'Split card',
	menuMerge: 'Merge with card below',
	menuDuplicate: 'Duplicate branch',
	menuFocus: 'Focus on this branch',
	menuExitFocus: 'Exit branch focus',
	menuCollapse: 'Collapse branch',
	menuExpand: 'Expand branch',
	menuCopyBranch: 'Copy branch text',
	menuExportBranch: 'Export branch to new note',
	menuDelete: 'Delete card',
	searchPlaceholder: 'Search cards…',
	searchNoMatches: '0 matches',
	searchMatches: (cur, total) => `${cur} / ${total}`,
	wordsCard: (n) => `Card ${n}`,
	wordsBranch: (n) => `Branch ${n}`,
	wordsTotal: (n) => `Total ${n}w`,
	touchDone: 'Done',
	touchBelow: 'Below',
	touchAbove: 'Above',
	touchChild: 'Child',
	touchSplit: 'Split',
	touchWrite: 'Edit',
	touchMove: 'Move',
	touchDelete: 'Delete',
	touchUndo: 'Undo',
	touchUp: 'Up',
	touchDown: 'Down',
	touchOut: 'Outdent',
	touchIn: 'Indent',
	touchFinish: 'Done',
	markerAria: (num) => `Card ${num}`,
	setLanguageName: 'Interface language',
	setLanguageDesc: 'Auto follows your Obsidian language (English or French).',
	setLangAuto: 'Auto (follow Obsidian)',
	setColWidthName: 'Column width',
	setColWidthDesc: 'Width of each card column in pixels.',
	setNumbersName: 'Show card numbers',
	setNumbersDesc: 'Display the section number (e.g. 1.2.4) in the corner of each card.',
	setWordCountName: 'Show word counter',
	setWordCountDesc: 'Display live word counts for the active card, branch, and full document in the top bar.',
	setHideMarkersName: 'Hide section markers in Markdown editor',
	setHideMarkersDesc: 'Displays each <!--section: 1.2--> marker as a subtle "§ 1.2" chip in Source and Live Preview modes without altering the file.',
	setAutoOpenName: 'Auto-open branch notes in card view',
	setAutoOpenDesc: 'Notes with "branch-writing: true" in frontmatter open directly in Branch Writer Cockpit.',
	setSyncScrollName: 'Sync scroll with side-by-side Markdown pane',
	setSyncScrollDesc: 'When the same note is open in a Markdown pane next to the cards, selecting a card scrolls the Markdown editor to its section.',
	setStatusTagsName: 'Show status accent bars from Markdown tags',
	setStatusTagsDesc: 'Displays a subtle colored bar on cards containing #draft/#todo (amber), #review (blue), or #done (green).',
	setTouchName: 'Touch mode',
	setTouchDesc: 'Shows a thumb-friendly bottom toolbar and enables tap-again to edit. Auto enables on mobile, tablets, and touchscreens.',
	setTouchAuto: 'Auto',
	setTouchAlways: 'Always',
	setTouchNever: 'Never',
	setReleaseNotesName: "Show What's New once after updates",
	setReleaseNotesDesc: 'Display a concise summary of benefits and how to use new features after an update.',
	setShortcutsHeading: 'Keyboard shortcuts',
	setShortcutsList: [
		'Arrow keys: navigate across cards and columns',
		'Enter or double-click: edit active card — Escape or Ctrl/Cmd+Enter: finish editing',
		'Ctrl/Cmd + Down / Up: add sibling card below / above — Ctrl/Cmd + Right: add child card',
		'Ctrl/Cmd + Alt + Arrow: move card together with its entire branch',
		'Ctrl/Cmd + Shift + S: split active card at cursor — Ctrl/Cmd + Shift + J: merge with card below',
		'Ctrl/Cmd + Shift + C: collapse or expand active branch',
		'Ctrl/Cmd + Shift + H: focus / zoom on active branch — Ctrl/Cmd + D: duplicate branch',
		'Ctrl/Cmd + F: search cards across all columns — Right-click any card for full menu',
		'Delete or Ctrl/Cmd + Backspace: delete card — Ctrl/Cmd + Z / Shift+Z: undo / redo',
		'Drag card on desktop: top half = before, bottom half = after, right edge = child',
	],
	setTouchHeading: 'Touch & mobile controls',
	setTouchList: [
		'Tap once to select a card, tap the selected card again to edit',
		'Bottom bar: Above, Below, Child, Edit, Move, Delete, Undo',
		'While editing: Done, Split, Below, Child (keep writing without dismissing keyboard)',
		'Move mode: Up, Down, Outdent, Indent, Done',
		'Narrow screens (<640 px): one column at a time with swipe navigation and breadcrumb bar',
	],
	whatsNewTitle: (v) => `Branch Writer Cockpit v${v} — What's New`,
	whatsNewBenefits: 'Why this update matters',
	whatsNewHowTo: 'How to set it up & use it',
	whatsNewSummary: 'New in this release',
	whatsNewToggle: "Show What's New once after future updates",
	whatsNewFeedback: 'Feedback & ideas (GitHub)',
	whatsNewSupport: 'Support on Ko-fi',
	whatsNewClose: 'Got it',
}

const FR: Strings = {
	pluginName: 'Branch Writer Cockpit',
	untitledNote: 'Sans titre en branches',
	ribbonNewNote: 'Nouvelle note en branches',
	actionViewFile: 'Voir le fichier Markdown',
	actionOpenRight: 'Ouvrir le fichier à droite',
	actionViewBranches: 'Ouvrir dans Branch Writer Cockpit',
	actionSearch: 'Rechercher dans l\'arbre (Ctrl/Cmd+F)',
	cmdNewNote: 'Nouvelle note en branches',
	cmdToggle: 'Basculer entre cartes et fichier Markdown',
	cmdOpenRight: 'Ouvrir le fichier Markdown à droite',
	cmdConvert: 'Convertir la note en branches (les titres donnent l\'arbre)',
	cmdCopyClean: 'Copier le texte propre sans marqueurs',
	cmdRevert: 'Revenir à une note Markdown ordinaire (retirer les marqueurs)',
	cmdSearch: 'Rechercher dans les cartes de l\'arbre actif',
	cmdSplit: 'Scinder la carte active au curseur',
	cmdToggleCollapse: 'Plier ou déplier la branche active',
	cmdToggleFocus: 'Zoomer / sortir du focus sur la branche active',
	cmdDuplicate: 'Dupliquer la carte active et sa branche',
	cmdExportClean: 'Exporter en nouvelle note Markdown propre (arbre entier)',
	cmdExportBranch: 'Exporter la branche active en nouvelle note Markdown',
	noticeConverted: 'Note découpée en cartes. Le texte n\'a pas changé, seuls des marqueurs ont été ajoutés.',
	noticeCopied: 'Texte copié sans les marqueurs de section.',
	noticeBranchCopied: 'Texte de la branche copié sans marqueurs.',
	noticeExported: (path) => `Note propre exportée : ${path}`,
	noticeReverted: 'La note est redevenue une note Markdown ordinaire.',
	noticeConflict: 'La note a changé ailleurs pendant votre écriture. Votre brouillon a été copié dans le presse-papiers.',
	noticeImagesAdded: (n) => (n > 1 ? `${n} images ajoutées` : 'Image ajoutée'),
	confirmDelete: (n) => `Supprimer cette carte et ses ${n} carte(s) imbriquée(s) ?`,
	confirmRevert: 'Retirer les marqueurs de cette note ? Tout le texte reste intact ; la structure en cartes sera retirée.',
	btnDelete: 'Supprimer',
	btnRevert: 'Retirer les marqueurs',
	btnCancel: 'Annuler',
	emptyHintTouch: 'Note vide — touchez « Dessous » pour écrire la première carte.',
	emptyHintDesktop: 'Note vide — appuyez sur Entrée pour écrire la première carte.',
	addBelowTooltip: 'Ajouter une carte dessous (Ctrl/Cmd + Bas)',
	addChildTooltip: 'Ajouter une carte fille (Ctrl/Cmd + Droite)',
	collapseTooltip: (n) => `Plier la branche (${n} carte(s))`,
	expandTooltip: (n) => `Déplier la branche (+${n} masquée(s))`,
	focusBadge: (num) => `Focus § ${num}`,
	focusExit: 'Quitter le focus',
	focusRoot: 'Tout l\'arbre',
	menuAddBelow: 'Ajouter une carte dessous',
	menuAddAbove: 'Ajouter une carte dessus',
	menuAddChild: 'Ajouter une carte fille',
	menuEdit: 'Modifier la carte',
	menuSplit: 'Scinder la carte',
	menuMerge: 'Fusionner avec la suivante',
	menuDuplicate: 'Dupliquer la branche',
	menuFocus: 'Zoomer sur cette branche',
	menuExitFocus: 'Quitter le focus de branche',
	menuCollapse: 'Plier la branche',
	menuExpand: 'Déplier la branche',
	menuCopyBranch: 'Copier le texte de la branche',
	menuExportBranch: 'Exporter la branche en nouvelle note',
	menuDelete: 'Supprimer la carte',
	searchPlaceholder: 'Rechercher dans les cartes…',
	searchNoMatches: '0 résultat',
	searchMatches: (cur, total) => `${cur} / ${total}`,
	wordsCard: (n) => `Carte ${n}`,
	wordsBranch: (n) => `Branche ${n}`,
	wordsTotal: (n) => `Total ${n} mots`,
	touchDone: 'Terminé',
	touchBelow: 'Dessous',
	touchAbove: 'Dessus',
	touchChild: 'Fille',
	touchSplit: 'Scinder',
	touchWrite: 'Écrire',
	touchMove: 'Déplacer',
	touchDelete: 'Suppr.',
	touchUndo: 'Annuler',
	touchUp: 'Monter',
	touchDown: 'Descendre',
	touchOut: 'Sortir',
	touchIn: 'Rentrer',
	touchFinish: 'Fini',
	markerAria: (num) => `Carte ${num}`,
	setLanguageName: 'Langue de l\'interface',
	setLanguageDesc: 'Auto suit la langue d\'Obsidian (français ou anglais).',
	setLangAuto: 'Automatique (suivre Obsidian)',
	setColWidthName: 'Largeur des colonnes',
	setColWidthDesc: 'Largeur de chaque colonne de cartes, en pixels.',
	setNumbersName: 'Afficher les numéros de carte',
	setNumbersDesc: 'Affiche le numéro de section (ex. 1.2.4) dans le coin de chaque carte.',
	setWordCountName: 'Afficher le compteur de mots',
	setWordCountDesc: 'Affiche le nombre de mots de la carte active, de la branche et du document dans la barre supérieure.',
	setHideMarkersName: 'Masquer les marqueurs dans l\'éditeur Markdown',
	setHideMarkersDesc: 'Remplace chaque <!--section: 1.2--> par une pastille discrète « § 1.2 » en mode source et aperçu en direct, sans modifier le fichier.',
	setAutoOpenName: 'Ouvrir automatiquement les notes en branches',
	setAutoOpenDesc: 'Les notes portant « branch-writing: true » dans l\'en-tête s\'ouvrent directement en colonnes.',
	setSyncScrollName: 'Synchroniser le défilement avec l\'éditeur Markdown à côté',
	setSyncScrollDesc: 'Si la même note est ouverte dans un volet Markdown à côté, cliquer sur une carte fait défiler l\'éditeur sur sa section.',
	setStatusTagsName: 'Afficher la barre d\'état via les tags Markdown',
	setStatusTagsDesc: 'Affiche une fine barre colorée sur les cartes contenant #draft/#brouillon (ambre), #review/#relecture (bleu) ou #done/#fini (vert).',
	setTouchName: 'Mode tactile',
	setTouchDesc: 'Affiche la barre d\'outils sous le pouce et permet d\'éditer en retouchant la carte active. « Automatique » s\'active sur mobile, tablette et écran tactile.',
	setTouchAuto: 'Automatique',
	setTouchAlways: 'Toujours',
	setTouchNever: 'Jamais',
	setReleaseNotesName: 'Afficher les nouveautés une fois après mise à jour',
	setReleaseNotesDesc: 'Affiche une synthèse claire des bénéfices et de la prise en main lors d\'une nouvelle version.',
	setShortcutsHeading: 'Raccourcis clavier',
	setShortcutsList: [
		'Flèches : naviguer entre les cartes et colonnes',
		'Entrée ou double-clic : éditer la carte — Échap ou Ctrl/Cmd+Entrée : terminer',
		'Ctrl/Cmd + Bas / Haut : nouvelle carte dessous / dessus — Ctrl/Cmd + Droite : nouvelle carte fille',
		'Ctrl/Cmd + Alt + Flèche : déplacer la carte avec toute sa branche',
		'Ctrl/Cmd + Maj + S : scinder la carte au curseur — Ctrl/Cmd + Maj + J : fusionner avec la suivante',
		'Ctrl/Cmd + Maj + C : plier ou déplier la branche active',
		'Ctrl/Cmd + Maj + H : zoomer sur la branche active — Ctrl/Cmd + D : dupliquer la branche',
		'Ctrl/Cmd + F : rechercher dans toutes les colonnes — Clic droit sur une carte : menu complet',
		'Suppr ou Ctrl/Cmd + Retour arrière : supprimer — Ctrl/Cmd + Z / Maj+Z : annuler / rétablir',
		'Glisser-déposer sur ordinateur : moitié haute = avant, moitié basse = après, bord droit = fille',
	],
	setTouchHeading: 'Au doigt (mobile et tablette)',
	setTouchList: [
		'Toucher une fois sélectionne la carte ; la retoucher ouvre l\'écriture',
		'Barre du bas : Dessus, Dessous, Fille, Écrire, Déplacer, Suppr., Annuler',
		'En écriture : Terminé, Scinder, Dessous, Fille (sans refermer le clavier)',
		'Mode Déplacer : Monter, Descendre, Sortir, Rentrer, Fini',
		'Petit écran (<640 px) : une colonne à la fois avec glissement latéral et fil d\'Ariane',
	],
	whatsNewTitle: (v) => `Branch Writer Cockpit v${v} — Nouveautés`,
	whatsNewBenefits: 'Pourquoi cette mise à jour est utile',
	whatsNewHowTo: 'Comment l\'utiliser tout de suite',
	whatsNewSummary: 'En synthèse dans cette version',
	whatsNewToggle: 'Afficher les nouveautés une fois après les prochaines mises à jour',
	whatsNewFeedback: 'Retours et idées (GitHub)',
	whatsNewSupport: 'Soutenir sur Ko-fi',
	whatsNewClose: 'Compris',
}

export function getStrings(lang: ResolvedLang): Strings {
	return lang === 'fr' ? FR : EN
}
