// MASQUER LES MARQUEURS DANS L'ÉDITEUR — pastille discrète « § 1.2 ».
// Utilise createSpan() d'Obsidian (conformité obsidianmd/prefer-create-el).

import { RangeSetBuilder } from '@codemirror/state'
import { Decoration, DecorationSet, EditorView, ViewPlugin, ViewUpdate, WidgetType } from '@codemirror/view'
import { estMarqueur } from './format'

class Pastille extends WidgetType {
	constructor(private numero: string) { super() }
	eq(autre: Pastille) { return autre.numero === this.numero }
	toDOM() {
		return createSpan({
			cls: 'eeb-pastille',
			text: `§ ${this.numero}`,
			attr: { 'aria-label': `Section ${this.numero}` },
		})
	}
	ignoreEvent() { return false }
}

function decorer(vue: EditorView): DecorationSet {
	const constructeur = new RangeSetBuilder<Decoration>()
	for (const { from, to } of vue.visibleRanges) {
		let pos = from
		while (pos <= to) {
			const ligne = vue.state.doc.lineAt(pos)
			const numero = estMarqueur(ligne.text)
			if (numero !== null && ligne.length > 0) {
				constructeur.add(ligne.from, ligne.to, Decoration.replace({ widget: new Pastille(numero) }))
			}
			pos = ligne.to + 1
		}
	}
	return constructeur.finish()
}

export const masquerMarqueurs = ViewPlugin.fromClass(
	class {
		decorations: DecorationSet
		constructor(vue: EditorView) { this.decorations = decorer(vue) }
		update(u: ViewUpdate) {
			if (u.docChanged || u.viewportChanged) this.decorations = decorer(u.view)
		}
	},
	{
		decorations: (v) => v.decorations,
		provide: (p) => EditorView.atomicRanges.of((vue) => vue.plugin(p)?.decorations ?? Decoration.none),
	},
)
