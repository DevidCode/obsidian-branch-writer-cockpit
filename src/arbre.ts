// LES GESTES SUR L'ARBRE — créer, scinder, déplacer, supprimer, rechercher, plier, naviguer.
//
// Tout se joue sur le document en mémoire ; l'écran et le fichier ne font que
// le refléter. Aucune fonction ici ne connaît Obsidian : elles s'éprouvent
// toutes seules (test/arbre.test.mjs).

import { Carte, Document, aplatir, carteNeuve } from './format'

export interface Place {
	carte: Carte
	parent: Carte | null
	/** Le tableau qui contient la carte : les filles du parent, ou les racines. */
	freres: Carte[]
	index: number
	profondeur: number
}

export function trouver(doc: Document, id: number): Place | null {
	const chercher = (freres: Carte[], parent: Carte | null, profondeur: number): Place | null => {
		for (let index = 0; index < freres.length; index++) {
			const carte = freres[index]
			if (carte.id === id) return { carte, parent, freres, index, profondeur }
			const trouve = chercher(carte.enfants, carte, profondeur + 1)
			if (trouve) return trouve
		}
		return null
	}
	return chercher(doc.racines, null, 0)
}

export function ancetres(doc: Document, id: number): Carte[] {
	const chemin: Carte[] = []
	let place = trouver(doc, id)
	while (place?.parent) {
		chemin.unshift(place.parent)
		place = trouver(doc, place.parent.id)
	}
	return chemin
}

export function descendants(carte: Carte): Carte[] {
	return carte.enfants.flatMap((e) => [e, ...descendants(e)])
}

function contient(carte: Carte, id: number): boolean {
	return carte.id === id || carte.enfants.some((e) => contient(e, id))
}

// ── CRÉER & SCINDER ─────────────────────────────────────────────────────────

export type OuCreer = 'dessous' | 'dessus' | 'enfant'

/** Crée une carte vide et rend son identifiant. Sans carte active : une racine. */
export function ajouter(doc: Document, id: number | null, ou: OuCreer): number {
	const neuve = carteNeuve()
	neuve.apres = doc.eol + doc.eol
	const place = id === null ? null : trouver(doc, id)
	if (!place) {
		doc.racines.push(neuve)
	} else if (ou === 'enfant') {
		place.carte.enfants.push(neuve)
	} else {
		place.freres.splice(ou === 'dessous' ? place.index + 1 : place.index, 0, neuve)
	}
	return neuve.id
}

/**
 * Scinde la carte à la position de curseur `pos` en deux cartes sœurs.
 * La partie avant reste dans la carte d'origine, la partie après devient la
 * nouvelle carte juste dessous. Rend l'identifiant de la nouvelle carte (ou null).
 */
export function scinder(doc: Document, id: number, pos: number): number | null {
	const place = trouver(doc, id)
	if (!place) return null
	const texte = place.carte.texte
	const coupe = Math.max(0, Math.min(pos, texte.length))
	const avant = texte.slice(0, coupe).replace(/[ \t]+$/gm, '').replace(/\s+$/, '')
	const apres = texte.slice(coupe).replace(/^\s+/, '')
	if (!avant && !apres) return null
	place.carte.texte = avant
	const neuve = carteNeuve(apres)
	neuve.apres = doc.eol + doc.eol
	place.freres.splice(place.index + 1, 0, neuve)
	return neuve.id
}

/**
 * Duplique une carte et toute sa descendance juste dessous elle.
 * Rend l'identifiant de la nouvelle carte racine clonée (ou null).
 */
export function dupliquer(doc: Document, id: number): number | null {
	const place = trouver(doc, id)
	if (!place) return null
	const cloner = (source: Carte): Carte => {
		const copie = carteNeuve(source.texte)
		copie.avant = source.avant
		copie.apres = source.apres || (doc.eol + doc.eol)
		copie.enfants = source.enfants.map(cloner)
		return copie
	}
	const clone = cloner(place.carte)
	place.freres.splice(place.index + 1, 0, clone)
	return clone.id
}

// ── SUPPRIMER ───────────────────────────────────────────────────────────────

/** Supprime la carte ET sa branche. Rend la carte où poser la sélection ensuite. */
export function supprimer(doc: Document, id: number): number | null {
	const place = trouver(doc, id)
	if (!place) return null
	place.freres.splice(place.index, 1)
	const voisine = place.freres[place.index] ?? place.freres[place.index - 1]
	return voisine?.id ?? place.parent?.id ?? null
}

// ── DÉPLACER ────────────────────────────────────────────────────────────────

export type Sens = 'haut' | 'bas' | 'gauche' | 'droite'

export function deplacer(doc: Document, id: number, sens: Sens): boolean {
	const place = trouver(doc, id)
	if (!place) return false
	const { carte, freres, index, parent } = place

	if (sens === 'haut' || sens === 'bas') {
		const pas = sens === 'haut' ? -1 : 1
		const cible = index + pas
		if (cible >= 0 && cible < freres.length) {
			freres.splice(index, 1)
			freres.splice(cible, 0, carte)
			return true
		}
		if (!parent) return false
		const placeParent = trouver(doc, parent.id)!
		const tante = placeParent.freres[placeParent.index + pas]
		if (!tante) return false
		freres.splice(index, 1)
		if (sens === 'haut') tante.enfants.push(carte)
		else tante.enfants.unshift(carte)
		return true
	}

	if (sens === 'gauche') {
		if (!parent) return false
		const placeParent = trouver(doc, parent.id)!
		freres.splice(index, 1)
		placeParent.freres.splice(placeParent.index + 1, 0, carte)
		return true
	}

	const soeur = freres[index - 1]
	if (!soeur) return false
	freres.splice(index, 1)
	soeur.enfants.push(carte)
	return true
}

export type Depot = 'avant' | 'apres' | 'enfant'

/** Glisser-déposer : pose la carte avant, après ou dans la cible. */
export function deposer(doc: Document, id: number, cibleId: number, ou: Depot): boolean {
	const place = trouver(doc, id)
	if (!place || id === cibleId) return false
	if (contient(place.carte, cibleId)) return false
	place.freres.splice(place.index, 1)
	const cible = trouver(doc, cibleId)!
	if (ou === 'enfant') cible.carte.enfants.push(place.carte)
	else cible.freres.splice(ou === 'apres' ? cible.index + 1 : cible.index, 0, place.carte)
	return true
}

/** Fusionne la carte avec celle du dessous : textes bout à bout, filles réunies. */
export function fusionnerDessous(doc: Document, id: number): boolean {
	const place = trouver(doc, id)
	if (!place) return false
	const suivante = place.freres[place.index + 1]
	if (!suivante) return false
	const a = place.carte.texte
	const b = suivante.texte
	place.carte.texte = a && b ? `${a}${doc.eol}${doc.eol}${b}` : a || b
	place.carte.enfants.push(...suivante.enfants)
	place.freres.splice(place.index + 1, 1)
	return true
}

// ── RECHERCHER ──────────────────────────────────────────────────────────────

/** Retourne les identifiants des cartes dont le texte contient la requête (insensible à la casse). */
export function rechercher(doc: Document, requete: string): number[] {
	const q = requete.trim().toLowerCase()
	if (!q) return []
	return aplatir(doc.racines)
		.filter((c) => c.texte.toLowerCase().includes(q) || c.numero.toLowerCase().includes(q))
		.map((c) => c.id)
}

// ── LES COLONNES À L'ÉCRAN ──────────────────────────────────────────────────

export interface Groupe {
	parent: Carte | null
	cartes: Carte[]
}

/**
 * Colonne 1 : les racines (ou uniquement `focusId` si le mode Focus est actif).
 * Colonne n+1 : les filles de chaque carte de la colonne n (sauf celles présentes
 * dans `pliees`), un groupe par mère.
 */
export function colonnes(doc: Document, pliees?: ReadonlySet<number>, focusId?: number | null): Groupe[][] {
	const resultat: Groupe[][] = []
	let courante: Groupe[] = []
	if (focusId !== undefined && focusId !== null) {
		const place = trouver(doc, focusId)
		if (place) courante = [{ parent: place.parent, cartes: [place.carte] }]
	}
	if (!courante.length && doc.racines.length) {
		courante = [{ parent: null, cartes: doc.racines }]
	}
	while (courante.length) {
		resultat.push(courante)
		courante = courante
			.flatMap((g) => g.cartes)
			.filter((c) => c.enfants.length > 0 && !(pliees && pliees.has(c.id)))
			.map((c) => ({ parent: c, cartes: c.enfants }))
	}
	return resultat
}

// ── NAVIGUER ────────────────────────────────────────────────────────────────

/** Haut/bas parcourent toute la colonne visible, d'un groupe à l'autre. */
export function voisine(
	doc: Document,
	id: number,
	sens: Sens,
	pliees?: ReadonlySet<number>,
	focusId?: number | null,
): number | null {
	const place = trouver(doc, id)
	if (!place) return null
	const placeFocus = focusId !== undefined && focusId !== null ? trouver(doc, focusId) : null
	if (sens === 'gauche') {
		if (placeFocus && id === placeFocus.carte.id) return null
		return place.parent?.id ?? null
	}
	if (sens === 'droite') {
		if (pliees && pliees.has(id)) return null
		return place.carte.enfants[0]?.id ?? null
	}
	const cols = colonnes(doc, pliees, focusId)
	const profRelative = placeFocus ? place.profondeur - placeFocus.profondeur : place.profondeur
	if (profRelative < 0) return null
	const colonne = cols[profRelative]?.flatMap((g) => g.cartes) ?? []
	const i = colonne.findIndex((c) => c.id === id)
	if (i === -1) return null
	return colonne[i + (sens === 'haut' ? -1 : 1)]?.id ?? null
}
