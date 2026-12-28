// LE FORMAT DU FICHIER — lire une note en cartes, et la réécrire.
//
// Une carte commence par un marqueur seul sur sa ligne :
//
//     <!--section: 1.2-->
//     Le texte de la carte, sur autant de lignes qu'on veut.
//
// Le numéro dit la place dans l'arbre : `1.2` est la deuxième fille de `1`.
// Format 100 % compatible Lineage / Branch Writing, et lecture/écriture sans
// perte octet pour octet. Les marqueurs écrits à l'intérieur d'un bloc de code
// clôturé (``` ou ~~~) sont ignorés.

export interface Carte {
	id: number
	/** Ligne d'origine du marqueur, fin de ligne comprise. Null pour une carte neuve. */
	marqueur: string | null
	/** Numéro lu dans le fichier (ou calculé à l'écriture pour une carte neuve). */
	numero: string
	/** Lignes vides avant le texte. */
	avant: string
	texte: string
	/** Blancs après le texte, retours à la ligne compris. */
	apres: string
	enfants: Carte[]
}

export interface Document {
	/** Tout ce qui précède la première carte : l'en-tête YAML, et rien d'autre en principe. */
	entete: string
	racines: Carte[]
	/** Fin de ligne du fichier, pour que les lignes neuves ressemblent aux anciennes. */
	eol: string
}

const MARQUEUR = /^[ \t]*<!--\s*section:\s*(\d+(?:\.\d+)*)[\w\s]*-->[ \t]*\r?\n?$/
const ENTETE_YAML = /^---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/
const CLOTURE_CODE = /^[ \t]*(```|~~~)/

let prochainId = 1
export const nouvelId = () => prochainId++

export function carteNeuve(texte = ''): Carte {
	return { id: nouvelId(), marqueur: null, numero: '', avant: '', texte, apres: '', enfants: [] }
}

/** Découpe en lignes en gardant chaque fin de ligne : les recoller rend le texte exact. */
export function lignes(texte: string): string[] {
	return texte.match(/[^\n]*\n|[^\n]+$/g) ?? []
}

/** Sépare un contenu en blancs d'avant, texte, blancs d'après. */
function decouper(contenu: string): Pick<Carte, 'avant' | 'texte' | 'apres'> {
	if (contenu.trim() === '') return { avant: '', texte: '', apres: contenu }
	const avant = contenu.match(/^(?:[ \t]*\r?\n)*/)![0]
	const reste = contenu.slice(avant.length)
	const apres = reste.match(/\s*$/)![0]
	return { avant, texte: reste.slice(0, reste.length - apres.length), apres }
}

export function estMarqueur(ligne: string): string | null {
	const m = MARQUEUR.exec(ligne)
	return m ? m[1] : null
}

/** Met à jour l'état de clôture de code (``` ou ~~~). */
function basculerCloture(ligne: string, cloture: string | null): string | null {
	const m = CLOTURE_CODE.exec(ligne)
	if (!m) return cloture
	if (cloture === null) return m[1]
	return m[1] === cloture ? null : cloture
}

export function aDesMarqueurs(texte: string): boolean {
	let cloture: string | null = null
	for (const l of lignes(texte)) {
		const suiv = basculerCloture(l, cloture)
		if (suiv !== cloture) {
			cloture = suiv
			continue
		}
		if (cloture === null && estMarqueur(l) !== null) return true
	}
	return false
}

export function analyser(texte: string): Document {
	const eol = texte.includes('\r\n') ? '\r\n' : '\n'
	const toutes = lignes(texte)

	// Cherche le premier marqueur hors bloc de code.
	let premier = -1
	let clotureInit: string | null = null
	for (let i = 0; i < toutes.length; i++) {
		const suiv = basculerCloture(toutes[i], clotureInit)
		if (suiv !== clotureInit) {
			clotureInit = suiv
			continue
		}
		if (clotureInit === null && estMarqueur(toutes[i]) !== null) {
			premier = i
			break
		}
	}

	// Pas encore de marqueur : l'en-tête reste à part, le reste devient une seule
	// carte. Rien ne se perd, rien n'est réinterprété sans qu'on l'ait demandé.
	if (premier === -1) {
		const yaml = texte.match(ENTETE_YAML)?.[0] ?? ''
		const corps = texte.slice(yaml.length)
		const doc: Document = { entete: yaml, racines: [], eol }
		if (corps.trim() !== '') doc.racines.push({ ...carteNeuve(), ...decouper(corps) })
		return doc
	}

	const doc: Document = { entete: toutes.slice(0, premier).join(''), racines: [], eol }
	const parNumero = new Map<string, Carte>()
	let courante: Carte | null = null
	let contenu: string[] = []
	let cloture: string | null = null

	const clore = () => {
		if (!courante) return
		Object.assign(courante, decouper(contenu.join('')))
		contenu = []
	}

	for (const ligne of toutes.slice(premier)) {
		const suiv = basculerCloture(ligne, cloture)
		if (suiv !== cloture) {
			cloture = suiv
			contenu.push(ligne)
			continue
		}
		const numero = cloture === null ? estMarqueur(ligne) : null
		if (numero === null) {
			contenu.push(ligne)
			continue
		}
		clore()
		const carte: Carte = { ...carteNeuve(), marqueur: ligne, numero }
		// Le parent est le numéro sans son dernier segment. S'il manque (un
		// fichier retouché à la main), on remonte jusqu'au premier ancêtre qui
		// existe : une carte n'est jamais perdue, au pire elle monte d'un étage.
		let parent: Carte | undefined
		const segments = numero.split('.')
		while (!parent && segments.length > 1) {
			segments.pop()
			parent = parNumero.get(segments.join('.'))
		}
		;(parent ? parent.enfants : doc.racines).push(carte)
		if (!parNumero.has(numero)) parNumero.set(numero, carte)
		courante = carte
	}
	clore()
	return doc
}

/** Renumérote l'arbre dans l'ordre où il se lit : 1, 1.1, 1.2, 2… */
export function numeroter(doc: Document): void {
	const parcourir = (cartes: Carte[], prefixe: string) =>
		cartes.forEach((c, i) => {
			c.numero = prefixe ? `${prefixe}.${i + 1}` : `${i + 1}`
			parcourir(c.enfants, c.numero)
		})
	parcourir(doc.racines, '')
}

export function aplatir(cartes: Carte[]): Carte[] {
	return cartes.flatMap((c) => [c, ...aplatir(c.enfants)])
}

export function serialiser(doc: Document): string {
	const eol = doc.eol
	const sorties: string[] = []
	const parcourir = (cartes: Carte[], prefixe: string) =>
		cartes.forEach((c, i) => {
			const numero = prefixe ? `${prefixe}.${i + 1}` : `${i + 1}`
			const ligne =
				c.marqueur !== null && estMarqueur(c.marqueur) === numero
					? c.marqueur
					: `<!--section: ${numero}-->${eol}`
			sorties.push(ligne, c.avant + c.texte + c.apres)
			parcourir(c.enfants, numero)
		})
	parcourir(doc.racines, '')

	let resultat = doc.entete
	for (let i = 0; i < sorties.length; i++) {
		if (i % 2 === 0 && resultat !== '' && !resultat.endsWith('\n')) resultat += eol
		resultat += sorties[i]
	}
	return resultat
}

/**
 * La note a changé ailleurs pendant qu'on écrivait dans une carte.
 * Garde le changement extérieur ET la frappe en cours si pas de conflit.
 */
export function reprendreEdition(nouveau: Document, numero: string, texteAvant: string, texteEnCours: string): Carte | null {
	numeroter(nouveau)
	const carte = aplatir(nouveau.racines).find((c) => c.numero === numero)
	if (!carte) return null
	if (carte.texte === texteEnCours) return carte
	if (carte.texte !== texteAvant) return null
	carte.texte = texteEnCours
	return carte
}

/** Le texte seul, sans en-tête ni marqueurs : ce qu'on publie ou qu'on colle ailleurs. */
export function textePropre(doc: Document): string {
	return aplatir(doc.racines)
		.map((c) => c.texte)
		.filter((t) => t.trim() !== '')
		.join('\n\n')
}

/** Le texte propre d'une carte et de toute sa descendance, sans marqueurs. */
export function texteBranche(carte: Carte): string {
	return aplatir([carte])
		.map((c) => c.texte)
		.filter((t) => t.trim() !== '')
		.join('\n\n')
}

export type StatutCarte = 'draft' | 'review' | 'done' | null

const TAGS_STATUT: Record<string, Exclude<StatutCarte, null>> = {
	draft: 'draft',
	todo: 'draft',
	wip: 'draft',
	brouillon: 'draft',
	afaire: 'draft',
	review: 'review',
	relecture: 'review',
	edit: 'review',
	done: 'done',
	fini: 'done',
	final: 'done',
	ready: 'done',
}

/**
 * Détecte un statut discret depuis les tags Markdown standards présents dans la carte
 * (hors blocs de code et code en ligne). Le dernier tag de statut rencontré l'emporte.
 */
export function detecterStatut(texte: string): StatutCarte {
	let statut: StatutCarte = null
	let cloture: string | null = null
	const re = /(?:^|[\s(])#([A-Za-zÀ-ÖØ-öø-ÿ0-9_-]+)/g
	for (const ligne of lignes(texte)) {
		const suiv = basculerCloture(ligne, cloture)
		if (suiv !== cloture) {
			cloture = suiv
			continue
		}
		if (cloture !== null) continue
		const sansCode = ligne.replace(/`[^`]*`/g, ' ')
		re.lastIndex = 0
		let m: RegExpExecArray | null
		while ((m = re.exec(sansCode)) !== null) {
			const tag = m[1].toLowerCase()
			if (tag in TAGS_STATUT) statut = TAGS_STATUT[tag]
		}
	}
	return statut
}

/** Retourne le numéro de ligne (base 0) du marqueur `<!--section: X.Y-->` hors blocs de code. */
export function ligneDeSection(texte: string, numero: string): number | null {
	let cloture: string | null = null
	const toutes = lignes(texte)
	for (let i = 0; i < toutes.length; i++) {
		const l = toutes[i]
		const suiv = basculerCloture(l, cloture)
		if (suiv !== cloture) {
			cloture = suiv
			continue
		}
		if (cloture === null && estMarqueur(l) === numero) return i
	}
	return null
}

/** Compte les mots d'un extrait Markdown (ignore la ponctuation isolée). */
export function compterMots(texte: string): number {
	const nettoye = texte
		.replace(/<!--[\s\S]*?-->/g, ' ')
		.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
		.replace(/[#*_~`>|[\]()]/g, ' ')
		.trim()
	if (!nettoye) return 0
	return nettoye.split(/\s+/).filter((w) => /[A-Za-z0-9À-ÖØ-öø-ÿ]/.test(w)).length
}

// ── CONVERTIR UNE NOTE ORDINAIRE ────────────────────────────────────────────

export function convertir(corps: string): Carte[] {
	const blocs: string[] = []
	let courant: string[] = []
	let cloture: string | null = null
	const pousser = () => {
		const t = courant.join('').replace(/\s+$/, '')
		if (t.trim() !== '') blocs.push(t)
		courant = []
	}
	for (const ligne of lignes(corps)) {
		const suiv = basculerCloture(ligne, cloture)
		if (suiv !== cloture) {
			cloture = suiv
			courant.push(ligne)
			continue
		}
		if (cloture === null && ligne.trim() === '') {
			pousser()
			continue
		}
		if (cloture === null && /^#{1,6}\s/.test(ligne)) {
			pousser()
			courant.push(ligne)
			pousser()
			continue
		}
		courant.push(ligne)
	}
	pousser()

	const racines: Carte[] = []
	const pile: { niveau: number; carte: Carte }[] = []
	for (const bloc of blocs) {
		const carte = carteNeuve(bloc)
		carte.apres = '\n\n'
		const titre = /^(#{1,6})\s/.exec(bloc)
		if (titre) {
			const niveau = titre[1].length
			while (pile.length && pile[pile.length - 1].niveau >= niveau) pile.pop()
			;(pile.length ? pile[pile.length - 1].carte.enfants : racines).push(carte)
			pile.push({ niveau, carte })
		} else {
			;(pile.length ? pile[pile.length - 1].carte.enfants : racines).push(carte)
		}
	}
	const toutes = aplatir(racines)
	if (toutes.length) toutes[toutes.length - 1].apres = '\n'
	return racines
}

/** Retire les marqueurs (hors blocs de code) : la note redevient une note ordinaire. */
export function retirerMarqueurs(texte: string): string {
	const out: string[] = []
	let cloture: string | null = null
	for (const l of lignes(texte)) {
		const suiv = basculerCloture(l, cloture)
		if (suiv !== cloture) {
			cloture = suiv
			out.push(l)
			continue
		}
		if (cloture === null && estMarqueur(l) !== null) continue
		out.push(l)
	}
	return out.join('')
}
