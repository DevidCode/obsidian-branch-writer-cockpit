// L'ÉCRAN EN COLONNES — Branch Writer Cockpit.
//
// Vue TextFileView d'Obsidian : colonnes de cartes synchronisées en direct avec
// la note Markdown source, recherche instantanée, scission au curseur, pliage de
// branche, compteur de mots, boutons discrets + sur bureau et barre tactile 48 px.

import {
	CachedMetadata, MarkdownRenderer, Notice, Platform, Scope, TextFileView, TFile, WorkspaceLeaf, setIcon,
} from 'obsidian'
import { confirmer } from './confirmer'
import {
	Carte, Document, analyser, aplatir, compterMots, numeroter, reprendreEdition, serialiser,
} from './format'
import {
	Depot, OuCreer, Sens, ajouter, ancetres, colonnes, deplacer, deposer, descendants, fusionnerDessous,
	rechercher, scinder, supprimer, trouver, voisine,
} from './arbre'
import type BranchWriterCockpit from '../main'

export const TYPE_VUE = 'branch-writer-cockpit'
const TYPE_GLISSE = 'application/x-branch-writer-cockpit'
const LARGEUR_ETROITE = 640

export class VueBranches extends TextFileView {
	private doc: Document = analyser('')
	private actif: number | null = null
	private edition: number | null = null
	private zoneActive: HTMLTextAreaElement | null = null
	private annuler: string[] = []
	private refaire: string[] = []
	private rendus = new Map<number, { texte: string; el: HTMLElement }>()
	private pliees = new Set<number>()
	private rechercheOuverte = false
	private requete = ''
	private resultatsRecherche: number[] = []
	private indexRecherche = 0
	private barreRecherche!: HTMLElement
	private champRecherche!: HTMLInputElement
	private compteurRecherche!: HTMLElement
	private ecran!: HTMLElement
	private fil!: HTMLElement
	private barre!: HTMLElement
	private modeDeplacer = false
	private etroit = false
	private raccourcisBranches = false
	private texteAvantEdition = ''
	private dernierClic: { id: number | null; quand: number } = { id: null, quand: 0 }

	constructor(leaf: WorkspaceLeaf, private plugin: BranchWriterCockpit) {
		super(leaf)
		this.scope = new Scope(this.app.scope)
		this.raccourcis()
	}

	getViewType() { return TYPE_VUE }
	getIcon() { return 'git-branch' }
	getDisplayText() { return this.file?.basename ?? this.plugin.t().pluginName }

	async onOpen() {
		const t = this.plugin.t()
		this.contentEl.empty()
		this.contentEl.addClass('eeb-vue')
		this.fil = this.contentEl.createDiv({ cls: 'eeb-fil' })
		this.construireBarreRecherche()
		this.ecran = this.contentEl.createDiv({ cls: 'eeb-ecran' })
		this.ecran.tabIndex = 0
		this.barre = this.contentEl.createDiv({ cls: 'eeb-barre' })

		const observateur = new ResizeObserver(() => {
			const etroit = this.contentEl.clientWidth > 0 && this.contentEl.clientWidth < LARGEUR_ETROITE
			if (etroit === this.etroit) return
			this.etroit = etroit
			this.dessiner()
		})
		observateur.observe(this.contentEl)
		this.register(() => observateur.disconnect())
		this.registerDomEvent(window, 'resize', () => this.caserBarre())

		this.registerDomEvent(this.contentEl, 'focusin', () => this.brancherRaccourcis())
		this.registerDomEvent(this.contentEl, 'focusout', (e) => {
			if (!this.contentEl.contains(e.relatedTarget as Node | null)) this.debrancherRaccourcis()
		})

		this.addAction('search', t.actionSearch, () => this.ouvrirRecherche())
		this.addAction('file-text', t.actionViewFile, () => { void this.plugin.basculer(this.leaf) })
		this.addAction('panel-right', t.actionOpenRight, () => { void this.plugin.ouvrirADroite(this) })

		this.ecran.addEventListener('mousedown', (e) => {
			if (e.target === this.ecran || (e.target as HTMLElement).hasClass('eeb-colonne')) this.ecran.focus()
		})
	}

	private construireBarreRecherche() {
		const t = this.plugin.t()
		this.barreRecherche = this.contentEl.createDiv({ cls: 'eeb-recherche' })
		this.barreRecherche.toggle(false)

		this.champRecherche = this.barreRecherche.createEl('input', {
			cls: 'eeb-recherche-input',
			attr: { type: 'search', placeholder: t.searchPlaceholder },
		})
		this.compteurRecherche = this.barreRecherche.createSpan({ cls: 'eeb-recherche-count' })

		const btnPrev = this.barreRecherche.createEl('button', { cls: 'eeb-recherche-btn', attr: { 'aria-label': 'Previous' } })
		setIcon(btnPrev, 'chevron-up')
		btnPrev.addEventListener('click', () => this.sauterResultat(-1))

		const btnNext = this.barreRecherche.createEl('button', { cls: 'eeb-recherche-btn', attr: { 'aria-label': 'Next' } })
		setIcon(btnNext, 'chevron-down')
		btnNext.addEventListener('click', () => this.sauterResultat(1))

		const btnClose = this.barreRecherche.createEl('button', { cls: 'eeb-recherche-btn', attr: { 'aria-label': 'Close' } })
		setIcon(btnClose, 'x')
		btnClose.addEventListener('click', () => this.fermerRecherche())

		this.champRecherche.addEventListener('input', () => {
			this.requete = this.champRecherche.value
			this.majRecherche(true)
		})
		this.champRecherche.addEventListener('keydown', (e) => {
			if (e.key === 'Enter') {
				e.preventDefault()
				this.sauterResultat(e.shiftKey ? -1 : 1)
			} else if (e.key === 'Escape') {
				e.preventDefault()
				this.fermerRecherche()
			}
		})
	}

	ouvrirRecherche() {
		this.finirEdition()
		this.rechercheOuverte = true
		this.barreRecherche.toggle(true)
		this.champRecherche.placeholder = this.plugin.t().searchPlaceholder
		this.champRecherche.focus()
		this.champRecherche.select()
		this.majRecherche(false)
	}

	private fermerRecherche() {
		this.rechercheOuverte = false
		this.requete = ''
		this.resultatsRecherche = []
		this.indexRecherche = 0
		if (this.champRecherche) this.champRecherche.value = ''
		if (this.barreRecherche) this.barreRecherche.toggle(false)
		this.dessiner()
		this.ecran?.focus()
	}

	private majRecherche(sauterPremier: boolean) {
		const t = this.plugin.t()
		this.resultatsRecherche = rechercher(this.doc, this.requete)
		if (!this.requete.trim()) {
			this.compteurRecherche.setText('')
			this.dessiner()
			return
		}
		if (this.resultatsRecherche.length === 0) {
			this.compteurRecherche.setText(t.searchNoMatches)
			this.dessiner()
			return
		}
		if (sauterPremier || this.indexRecherche >= this.resultatsRecherche.length) {
			this.indexRecherche = 0
		}
		const cible = this.resultatsRecherche[this.indexRecherche]
		this.deplierAncetres(cible)
		this.actif = cible
		this.compteurRecherche.setText(t.searchMatches(this.indexRecherche + 1, this.resultatsRecherche.length))
		this.dessiner()
	}

	private sauterResultat(pas: number) {
		if (!this.resultatsRecherche.length) return
		this.indexRecherche = (this.indexRecherche + pas + this.resultatsRecherche.length) % this.resultatsRecherche.length
		const cible = this.resultatsRecherche[this.indexRecherche]
		this.deplierAncetres(cible)
		this.actif = cible
		this.compteurRecherche.setText(this.plugin.t().searchMatches(this.indexRecherche + 1, this.resultatsRecherche.length))
		this.dessiner()
	}

	private deplierAncetres(id: number) {
		for (const anc of ancetres(this.doc, id)) {
			this.pliees.delete(anc.id)
		}
	}

	private brancherRaccourcis() {
		if (!this.scope || this.raccourcisBranches) return
		this.app.keymap.pushScope(this.scope)
		this.raccourcisBranches = true
	}

	private debrancherRaccourcis() {
		if (!this.scope || !this.raccourcisBranches) return
		this.app.keymap.popScope(this.scope)
		this.raccourcisBranches = false
	}

	async onClose() {
		this.debrancherRaccourcis()
	}

	tactile(): boolean {
		const r = this.plugin.reglages.modeTactile
		if (r === 'toujours') return true
		if (r === 'jamais') return false
		return Platform.isMobile || window.matchMedia('(pointer: coarse)').matches
	}

	// ── LE LIEN AVEC LE FICHIER ─────────────────────────────────────────────

	getViewData(): string {
		return serialiser(this.doc)
	}

	setViewData(data: string, clear: boolean): void {
		if (!clear && this.edition !== null) {
			this.recoudre(data)
			return
		}
		const numero = this.actif !== null ? this.numeroDe(this.actif) : null
		const plieesNumeros = new Set<string>()
		for (const pid of this.pliees) {
			const n = this.numeroDe(pid)
			if (n) plieesNumeros.add(n)
		}
		this.doc = analyser(data)
		numeroter(this.doc)
		this.rendus.clear()
		this.pliees.clear()
		const cartes = aplatir(this.doc.racines)
		for (const c of cartes) {
			if (plieesNumeros.has(c.numero)) this.pliees.add(c.id)
		}
		if (clear) {
			this.annuler = []
			this.refaire = []
		}
		this.actif = (numero && cartes.find((c) => c.numero === numero)?.id) || cartes[0]?.id || null
		this.edition = null
		this.zoneActive = null
		if (clear && this.app.workspace.getActiveViewOfType(VueBranches) === this) {
			window.setTimeout(() => { if (this.edition === null) this.ecran?.focus() }, 0)
		}
		if (clear && cartes.length === 1 && cartes[0].texte === '') {
			this.edition = cartes[0].id
			this.texteAvantEdition = ''
		}
		this.dessiner()
	}

	clear(): void {
		this.doc = analyser('')
		this.actif = null
		this.edition = null
		this.zoneActive = null
		this.rendus.clear()
		this.pliees.clear()
	}

	recharger(contenu: string) {
		if (contenu === this.getViewData()) return
		this.data = contenu
		this.setViewData(contenu, false)
	}

	private recoudre(contenu: string) {
		const place = this.edition !== null ? trouver(this.doc, this.edition) : null
		const numero = place?.carte.numero ?? ''
		const enCours = place?.carte.texte ?? ''
		const nouveau = analyser(contenu)
		const recousue = reprendreEdition(nouveau, numero, this.texteAvantEdition, enCours)
		this.doc = nouveau
		this.rendus.clear()
		if (recousue) {
			this.actif = recousue.id
			this.edition = recousue.id
		} else {
			this.edition = null
			this.zoneActive = null
			this.actif = aplatir(nouveau.racines).find((c) => c.numero === numero)?.id ?? nouveau.racines[0]?.id ?? null
			void navigator.clipboard.writeText(enCours)
			new Notice(this.plugin.t().noticeConflict, 10000)
		}
		this.data = this.getViewData()
		if (this.data !== contenu) this.requestSave()
		this.dessiner(recousue ? trouver(this.doc, recousue.id)?.profondeur ?? null : null)
	}

	private numeroDe(id: number): string | null {
		numeroter(this.doc)
		return trouver(this.doc, id)?.carte.numero ?? null
	}

	private memoriser() {
		this.annuler.push(this.getViewData())
		if (this.annuler.length > 200) this.annuler.shift()
		this.refaire = []
	}

	private modifie() {
		numeroter(this.doc)
		this.data = this.getViewData()
		this.requestSave()
	}

	private retablir(depuis: string[], vers: string[]) {
		const etat = depuis.pop()
		if (etat === undefined) return
		vers.push(this.getViewData())
		const numero = this.actif !== null ? this.numeroDe(this.actif) : null
		this.doc = analyser(etat)
		numeroter(this.doc)
		this.rendus.clear()
		this.actif = aplatir(this.doc.racines).find((c) => c.numero === numero)?.id ?? this.doc.racines[0]?.id ?? null
		this.modifie()
		this.dessiner()
	}

	// ── LES GESTES ──────────────────────────────────────────────────────────

	private creer(ou: OuCreer, cibleId?: number) {
		this.finirEdition()
		this.memoriser()
		const base = cibleId ?? this.actif
		if (ou === 'enfant' && base !== null) this.pliees.delete(base)
		this.actif = ajouter(this.doc, base, ou)
		this.modifie()
		this.editer(this.actif, false)
	}

	scinderCarteActive() {
		if (this.actif === null) return
		const place = trouver(this.doc, this.actif)
		if (!place) return
		let pos = place.carte.texte.length
		if (this.edition === this.actif && this.zoneActive) {
			place.carte.texte = this.zoneActive.value
			pos = this.zoneActive.selectionStart ?? place.carte.texte.length
		} else {
			const idxDouble = place.carte.texte.indexOf('\n\n')
			if (idxDouble !== -1) pos = idxDouble
			else {
				const idxLine = place.carte.texte.indexOf('\n')
				if (idxLine !== -1) pos = idxLine
				else return
			}
		}
		this.memoriser()
		this.edition = null
		this.zoneActive = null
		const nouvelleId = scinder(this.doc, place.carte.id, pos)
		if (nouvelleId === null) {
			this.annuler.pop()
			return
		}
		this.rendus.delete(place.carte.id)
		this.actif = nouvelleId
		this.modifie()
		this.editer(nouvelleId, false)
	}

	basculerPliage(id?: number) {
		const cible = id ?? this.actif
		if (cible === null) return
		const place = trouver(this.doc, cible)
		if (!place || place.carte.enfants.length === 0) return
		if (this.pliees.has(cible)) {
			this.pliees.delete(cible)
		} else {
			this.finirEdition()
			this.pliees.add(cible)
			if (this.actif !== null && descendants(place.carte).some((d) => d.id === this.actif)) {
				this.actif = cible
			}
		}
		this.dessiner(place.profondeur)
	}

	private bouger(sens: Sens) {
		if (this.actif === null) return
		this.finirEdition()
		const avant = this.getViewData()
		if (!deplacer(this.doc, this.actif, sens)) return
		this.annuler.push(avant)
		this.refaire = []
		this.modifie()
		this.dessiner()
	}

	private naviguer(sens: Sens) {
		if (this.actif === null) {
			this.actif = this.doc.racines[0]?.id ?? null
		} else {
			const id = voisine(this.doc, this.actif, sens, this.pliees)
			if (id === null) return
			this.actif = id
		}
		this.dessiner()
	}

	private async effacer() {
		if (this.actif === null) return
		this.finirEdition()
		const id = this.actif
		const place = trouver(this.doc, id)
		if (!place) return
		const t = this.plugin.t()
		const n = descendants(place.carte).length
		if (n > 0 && !(await confirmer(this.app, t.confirmDelete(n), t.btnDelete, t.btnCancel))) return
		if (this.actif !== id) return
		this.memoriser()
		this.pliees.delete(id)
		this.actif = supprimer(this.doc, this.actif)
		this.modifie()
		this.dessiner()
		this.ecran.focus()
	}

	private fusionner() {
		if (this.actif === null) return
		this.finirEdition()
		const avant = this.getViewData()
		if (!fusionnerDessous(this.doc, this.actif)) return
		this.annuler.push(avant)
		this.refaire = []
		this.rendus.delete(this.actif)
		this.modifie()
		this.dessiner()
	}

	private glisser(id: number, cible: number, ou: Depot) {
		const avant = this.getViewData()
		if (!deposer(this.doc, id, cible, ou)) return
		if (ou === 'enfant') this.pliees.delete(cible)
		this.annuler.push(avant)
		this.refaire = []
		this.actif = id
		this.modifie()
		this.dessiner()
	}

	// ── LE CLAVIER ──────────────────────────────────────────────────────────

	private raccourcis() {
		const s = this.scope!
		const horsEdition = (geste: () => void) => () => {
			if (this.edition !== null || document.activeElement === this.champRecherche) return true
			geste()
			return false
		}
		const fleches: [string, Sens][] = [['ArrowUp', 'haut'], ['ArrowDown', 'bas'], ['ArrowLeft', 'gauche'], ['ArrowRight', 'droite']]
		for (const [touche, sens] of fleches) {
			s.register([], touche, horsEdition(() => this.naviguer(sens)))
			s.register(['Mod', 'Alt'], touche, () => (this.bouger(sens), false))
		}
		s.register(['Mod'], 'ArrowDown', () => (this.creer('dessous'), false))
		s.register(['Mod'], 'ArrowUp', () => (this.creer('dessus'), false))
		s.register(['Mod'], 'ArrowRight', () => (this.creer('enfant'), false))
		s.register([], 'Enter', horsEdition(() => this.actif !== null ? this.editer(this.actif) : this.creer('dessous')))
		s.register(['Mod'], 'Enter', () => {
			if (this.edition !== null) this.finirEdition()
			else if (this.actif !== null) this.editer(this.actif)
			return false
		})
		s.register([], 'Escape', () => {
			if (this.edition !== null) {
				this.finirEdition()
				return false
			}
			if (this.rechercheOuverte) {
				this.fermerRecherche()
				return false
			}
			return true
		})
		s.register(['Mod'], 'f', () => {
			this.ouvrirRecherche()
			return false
		})
		s.register(['Mod', 'Shift'], 'S', () => {
			this.scinderCarteActive()
			return false
		})
		s.register(['Mod', 'Shift'], 'C', horsEdition(() => this.basculerPliage()))
		s.register([], 'Delete', horsEdition(() => { void this.effacer() }))
		s.register(['Mod'], 'Backspace', horsEdition(() => { void this.effacer() }))
		s.register(['Mod', 'Shift'], 'J', horsEdition(() => this.fusionner()))
		s.register(['Mod'], 'z', horsEdition(() => this.retablir(this.annuler, this.refaire)))
		s.register(['Mod', 'Shift'], 'z', horsEdition(() => this.retablir(this.refaire, this.annuler)))
		s.register(['Mod'], 'y', horsEdition(() => this.retablir(this.refaire, this.annuler)))
	}

	// ── ÉCRIRE DANS UNE CARTE ───────────────────────────────────────────────

	private editer(id: number, figer = true) {
		this.actif = id
		this.edition = id
		this.texteAvantEdition = trouver(this.doc, id)?.carte.texte ?? ''
		this.dessiner(figer ? trouver(this.doc, id)?.profondeur ?? null : null)
	}

	private finirEdition() {
		if (this.edition === null) return
		const place = trouver(this.doc, this.edition)
		if (place && place.carte.texte !== this.texteAvantEdition) {
			const carte = place.carte
			const fini = carte.texte
			carte.texte = this.texteAvantEdition
			this.annuler.push(this.getViewData())
			this.refaire = []
			carte.texte = fini
		}
		this.edition = null
		this.zoneActive = null
		this.modifie()
		this.dessiner()
		this.ecran.focus()
	}

	private zoneDeTexte(carte: Carte, el: HTMLElement) {
		const zone = el.createEl('textarea', { cls: 'eeb-saisie' })
		this.zoneActive = zone
		zone.value = carte.texte
		const ajuster = () => {
			zone.setCssProps({ height: 'auto' })
			zone.setCssProps({ height: `${zone.scrollHeight}px` })
		}
		zone.addEventListener('input', () => {
			carte.texte = zone.value
			ajuster()
			this.data = this.getViewData()
			this.requestSave()
			this.dessinerFil(carte)
		})
		zone.addEventListener('blur', () => {
			window.setTimeout(() => {
				if (this.edition === carte.id && document.activeElement !== zone) this.finirEdition()
			}, 0)
		})
		zone.addEventListener('paste', (e) => { void this.collerImages(e, e.clipboardData?.files, zone, carte) })
		zone.addEventListener('drop', (e) => { void this.collerImages(e, e.dataTransfer?.files, zone, carte) })
		zone.focus()
		zone.setSelectionRange(zone.value.length, zone.value.length)
		window.requestAnimationFrame(ajuster)
	}

	private async collerImages(e: Event, fichiers: FileList | undefined | null, zone: HTMLTextAreaElement, _carte: Carte) {
		const images = Array.from(fichiers ?? []).filter((f) => f.type.startsWith('image/'))
		if (!images.length || !this.file) return
		e.preventDefault()
		for (const image of images) {
			const ext = image.name.split('.').pop() || image.type.split('/')[1] || 'png'
			const d = new Date()
			const pad = (n: number) => String(n).padStart(2, '0')
			const horodatage = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
			const nom = image.name && image.name !== 'image.png'
				? image.name
				: `Pasted image ${horodatage}.${ext}`
			const chemin = await this.app.fileManager.getAvailablePathForAttachment(nom, this.file.path)
			const fichier = await this.app.vault.createBinary(chemin, await image.arrayBuffer())
			const lien = this.app.fileManager.generateMarkdownLink(fichier, this.file.path)
			const debut = zone.selectionStart
			const avant = zone.value.slice(0, debut)
			const retour = avant === '' || avant.endsWith('\n') ? '' : '\n'
			zone.setRangeText(`${retour}!${lien.replace(/^!/, '')}`, debut, zone.selectionEnd, 'end')
			zone.dispatchEvent(new Event('input'))
		}
		new Notice(this.plugin.t().noticeImagesAdded(images.length))
	}

	// ── LE DESSIN ───────────────────────────────────────────────────────────

	redessiner() {
		this.rendus.clear()
		this.dessiner()
	}

	private dessiner(figee: number | null = null) {
		if (!this.ecran) return
		const t = this.plugin.t()
		const largeur = this.plugin.reglages.largeurColonne
		this.contentEl.setCssProps({ '--eeb-largeur': `${largeur}px` })
		this.contentEl.toggleClass('eeb-numeros', this.plugin.reglages.afficherNumeros)
		this.contentEl.toggleClass('eeb-tactile', this.tactile())
		this.contentEl.toggleClass('eeb-etroit', this.etroit)
		this.dessinerBarre()
		numeroter(this.doc)

		const actif = this.actif !== null ? trouver(this.doc, this.actif) : null
		const lignee = new Set<number>()
		if (actif) {
			ancetres(this.doc, actif.carte.id).forEach((c) => lignee.add(c.id))
			descendants(actif.carte).forEach((c) => lignee.add(c.id))
		}
		const groupeActif = actif?.parent?.id ?? (actif ? 'racine' : null)
		const matchs = new Set<number>(this.resultatsRecherche)

		this.dessinerFil(actif?.carte ?? null)

		const defilements = this.ecran.findAll('.eeb-colonne').map((c) => c.scrollTop)
		const gaucheAvant = this.ecran.scrollLeft
		this.ecran.empty()
		if (this.doc.racines.length === 0) {
			const invite = this.ecran.createDiv({ cls: 'eeb-invite' })
			invite.setText(this.tactile() ? t.emptyHintTouch : t.emptyHintDesktop)
			return
		}

		const reperes: (HTMLElement | null)[] = []
		colonnes(this.doc, this.pliees).forEach((groupes, i) => {
			const col = this.ecran.createDiv({ cls: 'eeb-colonne' })
			let repere: HTMLElement | null = null
			for (const groupe of groupes) {
				const g = col.createDiv({ cls: 'eeb-groupe' })
				const cle = groupe.parent?.id ?? 'racine'
				if (cle === groupeActif) g.addClass('eeb-groupe-actif')
				if (groupe.parent && (lignee.has(groupe.parent.id) || groupe.parent.id === this.actif)) {
					g.addClass('eeb-groupe-lignee')
					if (groupe.parent.id === this.actif) repere = repere ?? g
				}
				for (const carte of groupe.cartes) {
					const el = this.dessinerCarte(carte, g, lignee, matchs)
					if (carte.id === this.actif || lignee.has(carte.id)) {
						if (!repere || carte.id === this.actif) repere = el
					}
				}
			}
			reperes.push(repere)
			col.scrollTop = defilements[i] ?? 0
		})

		this.ecran.scrollLeft = gaucheAvant

		window.requestAnimationFrame(() => {
			const cols = this.ecran.findAll('.eeb-colonne')
			reperes.forEach((el, i) => {
				if (!el || i === figee) return
				const col = cols[i]
				if (!col) return
				const haut = el.offsetTop - col.clientHeight / 2 + Math.min(el.offsetHeight, col.clientHeight) / 2
				col.scrollTo({ top: haut, behavior: 'smooth' })
			})
			const colActive = actif ? cols[actif.profondeur] : null
			if (colActive && this.etroit) {
				this.ecran.scrollTo({ left: colActive.offsetLeft, behavior: 'smooth' })
			} else if (colActive && figee === null) {
				const gauche = colActive.offsetLeft - this.ecran.clientWidth / 2 + colActive.offsetWidth / 2
				this.ecran.scrollTo({ left: Math.max(0, gauche), behavior: 'smooth' })
			}
		})
	}

	// ── LA BARRE D'OUTILS TACTILE ───────────────────────────────────────────

	private dessinerBarre() {
		if (!this.barre) return
		const t = this.plugin.t()
		this.barre.empty()
		this.barre.toggle(this.tactile())
		window.requestAnimationFrame(() => this.caserBarre())
		if (!this.tactile()) return

		const bouton = (icone: string, mot: string, geste: () => void, actif = true, cls = '') => {
			const b = this.barre.createEl('button', { cls: `eeb-bouton ${cls}`, attr: { 'aria-label': mot } })
			setIcon(b.createSpan({ cls: 'eeb-bouton-icone' }), icone)
			b.createSpan({ cls: 'eeb-bouton-mot', text: mot })
			b.disabled = !actif
			b.addEventListener('pointerdown', (e) => e.preventDefault())
			b.addEventListener('mousedown', (e) => e.preventDefault())
			b.addEventListener('click', (e) => {
				e.preventDefault()
				geste()
			})
		}
		const place = this.actif !== null ? trouver(this.doc, this.actif) : null
		const choisie = place !== null

		if (this.edition !== null) {
			this.barre.dataset.etat = 'ecrire'
			bouton('check', t.touchDone, () => this.finirEdition(), true, 'eeb-bouton-fort')
			bouton('scissors', t.touchSplit, () => this.scinderCarteActive(), true)
			bouton('arrow-down-to-line', t.touchBelow, () => this.creer('dessous'))
			bouton('corner-down-right', t.touchChild, () => this.creer('enfant'))
			return
		}

		if (this.modeDeplacer && place) {
			this.barre.dataset.etat = 'deplacer'
			const { index, freres, parent } = place
			bouton('arrow-up', t.touchUp, () => this.bouger('haut'), index > 0 || parent !== null)
			bouton('arrow-down', t.touchDown, () => this.bouger('bas'), index < freres.length - 1 || parent !== null)
			bouton('arrow-left', t.touchOut, () => this.bouger('gauche'), parent !== null)
			bouton('arrow-right', t.touchIn, () => this.bouger('droite'), index > 0)
			bouton('check', t.touchFinish, () => { this.modeDeplacer = false; this.dessiner() }, true, 'eeb-bouton-fort')
			return
		}

		this.modeDeplacer = false
		this.barre.dataset.etat = 'choisir'
		bouton('arrow-up-to-line', t.touchAbove, () => this.creer('dessus'), choisie)
		bouton('arrow-down-to-line', t.touchBelow, () => this.creer('dessous'))
		bouton('corner-down-right', t.touchChild, () => this.creer('enfant'), choisie)
		bouton('pencil', t.touchWrite, () => { if (this.actif !== null) this.editer(this.actif, false) }, choisie, 'eeb-bouton-fort')
		bouton('move', t.touchMove, () => { this.modeDeplacer = true; this.dessiner() }, choisie)
		bouton('trash-2', t.touchDelete, () => { void this.effacer() }, choisie)
		bouton('undo-2', t.touchUndo, () => this.retablir(this.annuler, this.refaire), this.annuler.length > 0)
	}

	private caserBarre() {
		if (!this.barre) return
		this.barre.setCssProps({ '--eeb-barre-marge': '0px' })
		if (!this.tactile()) return
		const nav = document.querySelector<HTMLElement>('.mobile-navbar')
		if (!nav) return
		const style = getComputedStyle(nav)
		if (style.display === 'none' || style.visibility === 'hidden') return
		const n = nav.getBoundingClientRect()
		const v = this.contentEl.getBoundingClientRect()
		if (n.height === 0 || n.right <= v.left || n.left >= v.right) return
		const recouvre = v.bottom - n.top
		if (recouvre > 0) this.barre.setCssProps({ '--eeb-barre-marge': `${Math.ceil(recouvre) + 6}px` })
	}

	private dessinerFil(carte: Carte | null) {
		this.fil.empty()
		const t = this.plugin.t()
		const gauche = this.fil.createDiv({ cls: 'eeb-fil-chemin' })
		if (carte) {
			const chemin = [...ancetres(this.doc, carte.id), carte]
			chemin.forEach((c, i) => {
				if (i) gauche.createSpan({ cls: 'eeb-fil-sep', text: '›' })
				const titre = c.texte.split('\n')[0].replace(/^#+\s*/, '').trim() || '…'
				const lien = gauche.createSpan({ cls: 'eeb-fil-etape', text: titre.length > 36 ? titre.slice(0, 35) + '…' : titre })
				lien.addEventListener('click', () => {
					this.finirEdition()
					this.actif = c.id
					this.dessiner()
				})
			})
		}

		if (this.plugin.reglages.afficherCompteurMots) {
			const toutes = aplatir(this.doc.racines)
			const totalMots = toutes.reduce((s, c) => s + compterMots(c.texte), 0)
			const motsCarte = carte ? compterMots(carte.texte) : 0
			const motsBranche = carte
				? [carte, ...descendants(carte)].reduce((s, c) => s + compterMots(c.texte), 0)
				: 0
			const stats = this.fil.createDiv({ cls: 'eeb-stats' })
			if (carte) {
				stats.createSpan({ text: t.wordsCard(motsCarte) })
				stats.createSpan({ cls: 'eeb-stats-sep', text: '·' })
				stats.createSpan({ text: t.wordsBranch(motsBranche) })
				stats.createSpan({ cls: 'eeb-stats-sep', text: '·' })
			}
			stats.createSpan({ text: t.wordsTotal(totalMots) })
		}
	}

	private dessinerCarte(carte: Carte, groupe: HTMLElement, lignee: Set<number>, matchs: Set<number>): HTMLElement {
		const t = this.plugin.t()
		const el = groupe.createDiv({ cls: 'eeb-carte' })
		el.dataset.id = String(carte.id)
		const estActive = carte.id === this.actif
		const estPliee = this.pliees.has(carte.id)
		const nbDesc = descendants(carte).length

		if (estActive) el.addClass('eeb-active')
		else if (lignee.has(carte.id)) el.addClass('eeb-lignee')
		if (carte.enfants.length) el.addClass('eeb-a-des-filles')
		if (estPliee) el.addClass('eeb-pliee')
		if (matchs.has(carte.id)) el.addClass('eeb-match')

		if (carte.id === this.edition) {
			el.addClass('eeb-en-edition')
			this.zoneDeTexte(carte, el)
		} else {
			el.appendChild(this.rendu(carte))
			el.draggable = !this.tactile()
		}
		el.createDiv({ cls: 'eeb-numero', text: carte.numero })

		// Pastille de pliage / dépliage pour les cartes avec filles
		if (nbDesc > 0 && carte.id !== this.edition) {
			const pli = el.createEl('button', {
				cls: `eeb-pli-btn${estPliee ? ' is-collapsed' : ''}`,
				text: estPliee ? `+${nbDesc}` : '−',
				attr: { 'aria-label': estPliee ? t.expandTooltip(nbDesc) : t.collapseTooltip(nbDesc), title: estPliee ? t.expandTooltip(nbDesc) : t.collapseTooltip(nbDesc) },
			})
			pli.addEventListener('click', (e) => {
				e.stopPropagation()
				this.basculerPliage(carte.id)
			})
		}

		// Boutons discrets "+" sur ordinateur (dessous / fille)
		if (!this.tactile() && carte.id !== this.edition) {
			const addBelow = el.createEl('button', {
				cls: 'eeb-quick-add eeb-quick-below',
				text: '+',
				attr: { 'aria-label': t.addBelowTooltip, title: t.addBelowTooltip },
			})
			addBelow.addEventListener('click', (e) => {
				e.stopPropagation()
				this.creer('dessous', carte.id)
			})
			const addChild = el.createEl('button', {
				cls: 'eeb-quick-add eeb-quick-child',
				text: '+',
				attr: { 'aria-label': t.addChildTooltip, title: t.addChildTooltip },
			})
			addChild.addEventListener('click', (e) => {
				e.stopPropagation()
				this.creer('enfant', carte.id)
			})
		}

		el.addEventListener('click', (e) => {
			if (carte.id === this.edition) return
			if ((e.target as HTMLElement).closest('a, button')) return
			const maintenant = Date.now()
			if (this.tactile() && carte.id === this.actif && !this.modeDeplacer) {
				this.editer(carte.id)
				return
			}
			if (this.dernierClic.id === carte.id && maintenant - this.dernierClic.quand < 450) {
				this.dernierClic = { id: null, quand: 0 }
				this.editer(carte.id)
				return
			}
			this.dernierClic = { id: carte.id, quand: maintenant }
			if (this.edition !== null) this.finirEdition()
			this.actif = carte.id
			this.dessiner(trouver(this.doc, carte.id)?.profondeur ?? null)
			this.ecran.focus()
		})
		this.glisserDeposer(el, carte)
		return el
	}

	private rendu(carte: Carte): HTMLElement {
		const deja = this.rendus.get(carte.id)
		if (deja && deja.texte === carte.texte) return deja.el
		const el = createDiv({ cls: 'eeb-contenu markdown-rendered' })
		if (carte.texte.trim() === '') el.createSpan({ cls: 'eeb-vide', text: '…' })
		else void MarkdownRenderer.render(this.app, carte.texte, el, this.file?.path ?? '', this)
		this.rendus.set(carte.id, { texte: carte.texte, el })
		return el
	}

	private glisserDeposer(el: HTMLElement, carte: Carte) {
		const zoneDe = (e: DragEvent): Depot => {
			const r = el.getBoundingClientRect()
			if (e.clientX > r.left + r.width * 0.75) return 'enfant'
			return e.clientY < r.top + r.height / 2 ? 'avant' : 'apres'
		}
		const nettoyer = () => el.removeClasses(['eeb-cible-avant', 'eeb-cible-apres', 'eeb-cible-enfant'])
		el.addEventListener('dragstart', (e) => {
			e.dataTransfer?.setData(TYPE_GLISSE, String(carte.id))
			if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
			el.addClass('eeb-glissee')
		})
		el.addEventListener('dragend', () => el.removeClass('eeb-glissee'))
		el.addEventListener('dragover', (e) => {
			if (!e.dataTransfer?.types.includes(TYPE_GLISSE)) return
			e.preventDefault()
			nettoyer()
			el.addClass(`eeb-cible-${zoneDe(e)}`)
		})
		el.addEventListener('dragleave', nettoyer)
		el.addEventListener('drop', (e) => {
			const id = Number(e.dataTransfer?.getData(TYPE_GLISSE))
			nettoyer()
			if (!id) return
			e.preventDefault()
			this.glisser(id, carte.id, zoneDe(e))
		})
	}
}

export function estNoteEnBranches(
	app: { metadataCache: { getFileCache(f: TFile): CachedMetadata | null } },
	file: TFile | null,
): boolean {
	if (!file || file.extension !== 'md') return false
	return app.metadataCache.getFileCache(file)?.frontmatter?.['branch-writing'] === true
}
