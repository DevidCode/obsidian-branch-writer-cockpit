// BRANCH WRITER COCKPIT — entry point.
//
// Notes with `branch-writing: true` in frontmatter open in a column-based card
// tree (Lineage-compatible Markdown format), synced live with the underlying file.

import { Extension } from '@codemirror/state'
import {
	App, MarkdownView, Modal, Notice, Plugin, PluginSettingTab, Setting, SettingDefinitionItem, TFile, TFolder, WorkspaceLeaf, normalizePath, requireApiVersion,
} from 'obsidian'
import {
	analyser, aDesMarqueurs, convertir, numeroter, retirerMarqueurs, serialiser, texteBranche, textePropre,
} from './src/format'
import { confirmer } from './src/confirmer'
import { LangSetting, ResolvedLang, Strings, getStrings, resolveLanguage } from './src/i18n'
import { masquerMarqueurs } from './src/masque'
import { getReleaseNote } from './src/release_notes'
import { TYPE_VUE, VueBranches, estNoteEnBranches } from './src/vue'

interface Reglages {
	langue: LangSetting
	largeurColonne: number
	afficherNumeros: boolean
	afficherCompteurMots: boolean
	masquerMarqueurs: boolean
	ouvertureAuto: boolean
	synchroDefilement: boolean
	badgesStatut: boolean
	modeTactile: 'auto' | 'toujours' | 'jamais'
	showReleaseNotes: boolean
	lastSeenVersion: string
}

const DEFAUT: Reglages = {
	langue: 'auto',
	largeurColonne: 340,
	afficherNumeros: false,
	afficherCompteurMots: true,
	masquerMarqueurs: true,
	ouvertureAuto: true,
	synchroDefilement: true,
	badgesStatut: true,
	modeTactile: 'auto',
	showReleaseNotes: true,
	lastSeenVersion: '',
}

export default class BranchWriterCockpit extends Plugin {
	reglages: Reglages = { ...DEFAUT }
	private enFichier = new WeakMap<WorkspaceLeaf, string>()
	private boutons = new WeakSet<MarkdownView>()
	private extensions: Extension[] = []

	resolvedLang(): ResolvedLang {
		return resolveLanguage(this.reglages.langue)
	}

	t(): Strings {
		return getStrings(this.resolvedLang())
	}

	async onload() {
		const charge = (await this.loadData()) as Partial<Reglages> | null
		this.reglages = { ...DEFAUT, ...(charge ?? {}) }
		this.registerView(TYPE_VUE, (leaf) => new VueBranches(leaf, this))
		this.addSettingTab(new OngletReglages(this.app, this))

		this.appliquerMasque()
		this.registerEditorExtension(this.extensions)

		this.addRibbonIcon('git-branch', this.t().ribbonNewNote, () => { void this.nouvelleNote() })
		this.commandes()

		this.registerEvent(this.app.workspace.on('file-open', (file) => this.surOuverture(file)))
		this.registerEvent(this.app.workspace.on('layout-change', () => this.poserBoutons()))
		this.registerEvent(this.app.workspace.on('active-leaf-change', (leaf) => {
			this.poserBoutons()
			if (leaf?.view instanceof MarkdownView) this.surOuverture(leaf.view.file)
		}))
		this.registerEvent(this.app.metadataCache.on('changed', (file) => {
			if (file === this.app.workspace.getActiveFile()) this.surOuverture(file)
		}))

		this.registerEvent(this.app.vault.on('modify', (file) => {
			if (!(file instanceof TFile)) return
			const vues = this.app.workspace.getLeavesOfType(TYPE_VUE)
				.map((l) => l.view)
				.filter((v): v is VueBranches => v instanceof VueBranches && v.file === file)
			if (!vues.length) return
			void this.app.vault.read(file).then((contenu) => {
				vues.forEach((v) => v.recharger(contenu))
			})
		}))

		this.app.workspace.onLayoutReady(() => {
			this.poserBoutons()
			void this.maybeShowWhatsNew()
			if (!this.reglages.ouvertureAuto) return
			this.app.workspace.getLeavesOfType('markdown').forEach((leaf) => {
				if (!(leaf.view instanceof MarkdownView)) return
				const file = leaf.view.file
				if (file && estNoteEnBranches(this.app, file)) void this.ouvrirEnCartes(leaf, file)
			})
		})
	}

	private async maybeShowWhatsNew() {
		const ver = this.manifest.version
		if (!this.reglages.showReleaseNotes || this.reglages.lastSeenVersion === ver) return
		const note = getReleaseNote(ver, this.resolvedLang())
		this.reglages.lastSeenVersion = ver
		await this.saveData(this.reglages)
		if (note) new WhatsNewModal(this.app, this).open()
	}

	async sauver() {
		await this.saveData(this.reglages)
		this.appliquerMasque()
		this.app.workspace.updateOptions()
		this.app.workspace.getLeavesOfType(TYPE_VUE).forEach((l) => {
			if (l.view instanceof VueBranches) l.view.redessiner()
		})
	}

	private appliquerMasque() {
		this.extensions.length = 0
		if (this.reglages.masquerMarqueurs) this.extensions.push(masquerMarqueurs)
	}

	// ── BASCULER ENTRE CARTES ET FICHIER ────────────────────────────────────

	private surOuverture(file: TFile | null) {
		if (!this.reglages.ouvertureAuto || !file || !estNoteEnBranches(this.app, file)) return
		const vue = this.app.workspace.getActiveViewOfType(MarkdownView)
		if (!vue || vue.file !== file) return
		const leaf = vue.leaf
		const essayer = () => {
			const v = leaf.view
			if (!(v instanceof MarkdownView) || v.file !== file) return
			if (this.enFichier.get(leaf) === file.path) return
			void this.ouvrirEnCartes(leaf, file)
		}
		window.setTimeout(essayer, 0)
		window.setTimeout(essayer, 400)
	}

	async ouvrirEnCartes(leaf: WorkspaceLeaf, file: TFile) {
		this.enFichier.delete(leaf)
		await leaf.setViewState({ type: TYPE_VUE, state: { file: file.path }, active: true })
	}

	async ouvrirEnFichier(leaf: WorkspaceLeaf, file: TFile) {
		this.enFichier.set(leaf, file.path)
		await leaf.setViewState({ type: 'markdown', state: { file: file.path, mode: 'source' }, active: true })
	}

	async basculer(leaf: WorkspaceLeaf) {
		const vue = leaf.view
		if (vue instanceof VueBranches && vue.file) {
			await vue.save()
			await this.ouvrirEnFichier(leaf, vue.file)
		} else if (vue instanceof MarkdownView && vue.file) {
			await this.ouvrirEnCartes(leaf, vue.file)
		}
	}

	async ouvrirADroite(vue: VueBranches) {
		if (!vue.file) return
		await vue.save()
		const droite = this.app.workspace.getLeaf('split', 'vertical')
		this.enFichier.set(droite, vue.file.path)
		await droite.setViewState({ type: 'markdown', state: { file: vue.file.path, mode: 'source' } })
		this.app.workspace.setActiveLeaf(vue.leaf, { focus: true })
	}

	private poserBoutons() {
		this.app.workspace.getLeavesOfType('markdown').forEach((leaf) => {
			const vue = leaf.view
			if (!(vue instanceof MarkdownView) || this.boutons.has(vue)) return
			this.boutons.add(vue)
			const bouton = vue.addAction('git-branch', this.t().actionViewBranches, () => { void this.basculer(leaf) })
			const afficher = () => bouton.toggle(estNoteEnBranches(this.app, vue.file))
			afficher()
			this.registerEvent(this.app.workspace.on('file-open', afficher))
			this.registerEvent(this.app.metadataCache.on('changed', afficher))
		})
	}

	// ── LES COMMANDES ───────────────────────────────────────────────────────

	private commandes() {
		const t = this.t()

		this.addCommand({
			id: 'new-branch-note',
			name: t.cmdNewNote,
			callback: () => { void this.nouvelleNote() },
		})

		this.addCommand({
			id: 'toggle-view',
			name: t.cmdToggle,
			checkCallback: (verifier) => {
				const leaf = this.app.workspace.getMostRecentLeaf()
				const vue = leaf?.view
				const possible = vue instanceof VueBranches || (vue instanceof MarkdownView && estNoteEnBranches(this.app, vue.file))
				if (verifier) return possible
				if (leaf && possible) void this.basculer(leaf)
			},
		})

		this.addCommand({
			id: 'open-right',
			name: t.cmdOpenRight,
			checkCallback: (verifier) => {
				const vue = this.app.workspace.getActiveViewOfType(VueBranches)
				if (verifier) return !!vue
				if (vue) void this.ouvrirADroite(vue)
			},
		})

		this.addCommand({
			id: 'convert-note',
			name: t.cmdConvert,
			checkCallback: (verifier) => {
				const vue = this.app.workspace.getActiveViewOfType(MarkdownView)
				const possible = !!vue?.file && !estNoteEnBranches(this.app, vue.file)
				if (verifier) return possible
				if (vue?.file && possible) void this.convertir(vue.leaf, vue.file)
			},
		})

		this.addCommand({
			id: 'search-tree',
			name: t.cmdSearch,
			checkCallback: (verifier) => {
				const vue = this.app.workspace.getActiveViewOfType(VueBranches)
				if (verifier) return !!vue
				if (vue) vue.ouvrirRecherche()
			},
		})

		this.addCommand({
			id: 'split-card',
			name: t.cmdSplit,
			checkCallback: (verifier) => {
				const vue = this.app.workspace.getActiveViewOfType(VueBranches)
				if (verifier) return !!vue
				if (vue) vue.scinderCarteActive()
			},
		})

		this.addCommand({
			id: 'toggle-collapse',
			name: t.cmdToggleCollapse,
			checkCallback: (verifier) => {
				const vue = this.app.workspace.getActiveViewOfType(VueBranches)
				if (verifier) return !!vue
				if (vue) vue.basculerPliage()
			},
		})

		this.addCommand({
			id: 'toggle-focus',
			name: t.cmdToggleFocus,
			checkCallback: (verifier) => {
				const vue = this.app.workspace.getActiveViewOfType(VueBranches)
				if (verifier) return !!vue
				if (vue) vue.basculerFocus()
			},
		})

		this.addCommand({
			id: 'duplicate-card',
			name: t.cmdDuplicate,
			checkCallback: (verifier) => {
				const vue = this.app.workspace.getActiveViewOfType(VueBranches)
				if (verifier) return !!vue
				if (vue) vue.dupliquerCarteActive()
			},
		})

		this.addCommand({
			id: 'export-clean-note',
			name: t.cmdExportClean,
			checkCallback: (verifier) => {
				const file = this.app.workspace.getActiveFile()
				const possible = !!file && estNoteEnBranches(this.app, file)
				if (verifier) return possible
				if (file && possible) {
					void this.app.vault.read(file).then((contenu) =>
						this.exporterNotePropre(file, textePropre(analyser(contenu)), 'clean'))
				}
			},
		})

		this.addCommand({
			id: 'export-branch-note',
			name: t.cmdExportBranch,
			checkCallback: (verifier) => {
				const vue = this.app.workspace.getActiveViewOfType(VueBranches)
				const carte = vue?.carteActive()
				const possible = !!vue?.file && !!carte
				if (verifier) return possible
				if (vue?.file && carte) {
					const titre = carte.texte.split('\n')[0].replace(/^#+\s*/, '').replace(/[\\/:*?"<>|]/g, '').trim().slice(0, 48)
					void this.exporterNotePropre(vue.file, texteBranche(carte), titre || `section-${carte.numero}`)
				}
			},
		})

		this.addCommand({
			id: 'copy-clean-text',
			name: t.cmdCopyClean,
			checkCallback: (verifier) => {
				const file = this.app.workspace.getActiveFile()
				const possible = !!file && estNoteEnBranches(this.app, file)
				if (verifier) return possible
				if (file && possible) void this.copierTexte(file)
			},
		})

		this.addCommand({
			id: 'revert-note',
			name: t.cmdRevert,
			checkCallback: (verifier) => {
				const file = this.app.workspace.getActiveFile()
				const possible = !!file && estNoteEnBranches(this.app, file)
				if (verifier) return possible
				if (file && possible) void this.retirer(file)
			},
		})
	}

	async nouvelleNote() {
		const parent = this.app.fileManager.getNewFileParent(this.app.workspace.getActiveFile()?.path ?? '')
		const dossier = parent instanceof TFolder ? parent.path : ''
		const base = this.t().untitledNote
		let chemin = normalizePath(`${dossier}/${base}.md`)
		for (let i = 1; this.app.vault.getAbstractFileByPath(chemin); i++) {
			chemin = normalizePath(`${dossier}/${base} ${i}.md`)
		}
		const fichier = await this.app.vault.create(chemin, '---\nbranch-writing: true\n---\n<!--section: 1-->\n')
		await this.ouvrirEnCartes(this.app.workspace.getLeaf(false), fichier)
	}

	private async convertir(leaf: WorkspaceLeaf, file: TFile) {
		await this.app.vault.process(file, (texte) => {
			if (aDesMarqueurs(texte)) return texte
			const doc = analyser('')
			const yaml = texte.match(/^---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/)?.[0] ?? ''
			doc.entete = yaml
			doc.racines = convertir(texte.slice(yaml.length))
			numeroter(doc)
			return serialiser(doc)
		})
		await this.app.fileManager.processFrontMatter(file, (fm: Record<string, unknown>) => { fm['branch-writing'] = true })
		new Notice(this.t().noticeConverted)
		await this.ouvrirEnCartes(leaf, file)
	}

	private async copierTexte(file: TFile) {
		const doc = analyser(await this.app.vault.read(file))
		await navigator.clipboard.writeText(textePropre(doc))
		new Notice(this.t().noticeCopied)
	}

	async exporterNotePropre(source: TFile, contenu: string, suffixe = 'clean') {
		const dossier = source.parent?.path && source.parent.path !== '/' ? source.parent.path : ''
		const base = `${source.basename} - ${suffixe}`
		let chemin = normalizePath(dossier ? `${dossier}/${base}.md` : `${base}.md`)
		for (let i = 1; this.app.vault.getAbstractFileByPath(chemin); i++) {
			chemin = normalizePath(dossier ? `${dossier}/${base} ${i}.md` : `${base} ${i}.md`)
		}
		const fichier = await this.app.vault.create(chemin, contenu.trimEnd() + '\n')
		new Notice(this.t().noticeExported(fichier.path))
		await this.app.workspace.getLeaf('tab').openFile(fichier)
	}

	private async retirer(file: TFile) {
		const t = this.t()
		if (!(await confirmer(this.app, t.confirmRevert, t.btnRevert, t.btnCancel))) return
		for (const leaf of this.app.workspace.getLeavesOfType(TYPE_VUE)) {
			if (leaf.view instanceof VueBranches && leaf.view.file === file) await this.ouvrirEnFichier(leaf, file)
		}
		await this.app.vault.process(file, retirerMarqueurs)
		await this.app.fileManager.processFrontMatter(file, (fm: Record<string, unknown>) => { delete fm['branch-writing'] })
		new Notice(t.noticeReverted)
	}
}

class WhatsNewModal extends Modal {
	constructor(app: App, private plugin: BranchWriterCockpit) { super(app) }

	onOpen() {
		const { contentEl } = this
		const t = this.plugin.t()
		const ver = this.plugin.manifest.version
		const note = getReleaseNote(ver, this.plugin.resolvedLang())

		contentEl.empty()
		contentEl.addClass('eeb-whatsnew-modal')
		contentEl.createEl('h2', { text: t.whatsNewTitle(ver) })

		const isFr = this.plugin.resolvedLang() === 'fr'
		const support = contentEl.createDiv({ cls: 'eeb-whatsnew-support' })
		support.createEl('p', {
			cls: 'eeb-whatsnew-support-text',
			text: isFr
				? 'Ce plugin est gratuit et open source. S\'il vous fait gagner du temps, vous pouvez soutenir son développement :'
				: 'This plugin is free and open source. If it saves you time, you can support development:',
		})
		const actions = support.createDiv({ cls: 'eeb-whatsnew-support-actions' })
		actions.createEl('a', {
			text: t.whatsNewSupport,
			cls: 'eeb-whatsnew-kofi-btn',
			href: 'https://ko-fi.com/devidcode',
			attr: { target: '_blank', rel: 'noopener noreferrer' },
		})
		actions.createEl('a', {
			text: 'YouTube @DevidCode',
			cls: 'eeb-whatsnew-secondary-link',
			href: 'https://www.youtube.com/@DevidCode',
			attr: { target: '_blank', rel: 'noopener noreferrer' },
		})
		actions.createEl('a', {
			text: t.whatsNewFeedback,
			cls: 'eeb-whatsnew-secondary-link',
			href: 'https://github.com/DevidCode/obsidian-branch-writer-cockpit/issues',
			attr: { target: '_blank', rel: 'noopener noreferrer' },
		})

		if (note) {
			contentEl.createEl('h3', { text: t.whatsNewBenefits })
			const benUl = contentEl.createEl('ul')
			for (const line of note.benefits) benUl.createEl('li', { text: line })

			contentEl.createEl('h3', { text: t.whatsNewHowTo })
			const howOl = contentEl.createEl('ol')
			for (const line of note.howTo) howOl.createEl('li', { text: line })

			contentEl.createEl('h3', { text: t.whatsNewSummary })
			const sumUl = contentEl.createEl('ul')
			for (const line of note.summary) sumUl.createEl('li', { text: line })
		}

		new Setting(contentEl)
			.setName(t.whatsNewToggle)
			.addToggle((tog) => tog
				.setValue(this.plugin.reglages.showReleaseNotes)
				.onChange(async (v) => {
					this.plugin.reglages.showReleaseNotes = v
					await this.plugin.sauver()
				}))

		const footer = contentEl.createDiv({ cls: 'eeb-whatsnew-footer' })
		footer.createEl('button', { text: t.whatsNewClose, cls: 'mod-cta' })
			.addEventListener('click', () => this.close())
	}

	onClose() {
		this.contentEl.empty()
	}
}

class OngletReglages extends PluginSettingTab {
	constructor(app: App, private plugin: BranchWriterCockpit) { super(app, plugin) }

	getControlValue(key: string): unknown {
		return this.plugin.reglages[key as keyof Reglages]
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		;(this.plugin.reglages as unknown as Record<string, unknown>)[key] = value
		await this.plugin.sauver()
		if (key === 'langue') {
			if (requireApiVersion('1.13.0')) {
				this.update()
			}
		}
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		const t = this.plugin.t()
		const toGuideItems = (lines: string[]) => lines.map((ligne) => {
			const sep = ligne.indexOf(':')
			if (sep > 0) {
				return {
					name: ligne.slice(0, sep).trim(),
					desc: ligne.slice(sep + 1).trim(),
					searchable: false,
				}
			}
			return { name: ligne, searchable: false }
		})

		return [
			{
				name: t.setLanguageName,
				desc: t.setLanguageDesc,
				control: {
					type: 'dropdown',
					key: 'langue',
					options: {
						auto: t.setLangAuto,
						en: 'English',
						fr: 'Français',
					},
				},
			},
			{
				name: t.setColWidthName,
				desc: t.setColWidthDesc,
				control: {
					type: 'slider',
					key: 'largeurColonne',
					min: 220,
					max: 600,
					step: 20,
				},
			},
			{
				name: t.setNumbersName,
				desc: t.setNumbersDesc,
				control: { type: 'toggle', key: 'afficherNumeros' },
			},
			{
				name: t.setWordCountName,
				desc: t.setWordCountDesc,
				control: { type: 'toggle', key: 'afficherCompteurMots' },
			},
			{
				name: t.setHideMarkersName,
				desc: t.setHideMarkersDesc,
				control: { type: 'toggle', key: 'masquerMarqueurs' },
			},
			{
				name: t.setAutoOpenName,
				desc: t.setAutoOpenDesc,
				control: { type: 'toggle', key: 'ouvertureAuto' },
			},
			{
				name: t.setSyncScrollName,
				desc: t.setSyncScrollDesc,
				control: { type: 'toggle', key: 'synchroDefilement' },
			},
			{
				name: t.setStatusTagsName,
				desc: t.setStatusTagsDesc,
				control: { type: 'toggle', key: 'badgesStatut' },
			},
			{
				name: t.setTouchName,
				desc: t.setTouchDesc,
				control: {
					type: 'dropdown',
					key: 'modeTactile',
					options: {
						auto: t.setTouchAuto,
						toujours: t.setTouchAlways,
						jamais: t.setTouchNever,
					},
				},
			},
			{
				name: t.setReleaseNotesName,
				desc: t.setReleaseNotesDesc,
				control: { type: 'toggle', key: 'showReleaseNotes' },
			},
			{
				type: 'group',
				heading: t.setShortcutsHeading,
				items: toGuideItems(t.setShortcutsList),
			},
			{
				type: 'group',
				heading: t.setTouchHeading,
				items: toGuideItems(t.setTouchList),
			},
		]
	}

	display() {
		this.renderLegacy()
	}

	private renderLegacy() {
		const { containerEl } = this
		containerEl.empty()
		const r = this.plugin.reglages
		const t = this.plugin.t()

		new Setting(containerEl)
			.setName(t.setLanguageName)
			.setDesc(t.setLanguageDesc)
			.addDropdown((d) => d
				.addOption('auto', t.setLangAuto)
				.addOption('en', 'English')
				.addOption('fr', 'Français')
				.setValue(r.langue)
				.onChange(async (v) => {
					r.langue = v as LangSetting
					await this.plugin.sauver()
					this.renderLegacy()
				}))

		new Setting(containerEl)
			.setName(t.setColWidthName)
			.setDesc(t.setColWidthDesc)
			.addSlider((s) => s.setLimits(220, 600, 20).setValue(r.largeurColonne)
				.onChange(async (v) => { r.largeurColonne = v; await this.plugin.sauver() }))

		new Setting(containerEl)
			.setName(t.setNumbersName)
			.setDesc(t.setNumbersDesc)
			.addToggle((tog) => tog.setValue(r.afficherNumeros)
				.onChange(async (v) => { r.afficherNumeros = v; await this.plugin.sauver() }))

		new Setting(containerEl)
			.setName(t.setWordCountName)
			.setDesc(t.setWordCountDesc)
			.addToggle((tog) => tog.setValue(r.afficherCompteurMots)
				.onChange(async (v) => { r.afficherCompteurMots = v; await this.plugin.sauver() }))

		new Setting(containerEl)
			.setName(t.setHideMarkersName)
			.setDesc(t.setHideMarkersDesc)
			.addToggle((tog) => tog.setValue(r.masquerMarqueurs)
				.onChange(async (v) => { r.masquerMarqueurs = v; await this.plugin.sauver() }))

		new Setting(containerEl)
			.setName(t.setAutoOpenName)
			.setDesc(t.setAutoOpenDesc)
			.addToggle((tog) => tog.setValue(r.ouvertureAuto)
				.onChange(async (v) => { r.ouvertureAuto = v; await this.plugin.sauver() }))

		new Setting(containerEl)
			.setName(t.setSyncScrollName)
			.setDesc(t.setSyncScrollDesc)
			.addToggle((tog) => tog.setValue(r.synchroDefilement)
				.onChange(async (v) => { r.synchroDefilement = v; await this.plugin.sauver() }))

		new Setting(containerEl)
			.setName(t.setStatusTagsName)
			.setDesc(t.setStatusTagsDesc)
			.addToggle((tog) => tog.setValue(r.badgesStatut)
				.onChange(async (v) => { r.badgesStatut = v; await this.plugin.sauver() }))

		new Setting(containerEl)
			.setName(t.setTouchName)
			.setDesc(t.setTouchDesc)
			.addDropdown((d) => d
				.addOption('auto', t.setTouchAuto)
				.addOption('toujours', t.setTouchAlways)
				.addOption('jamais', t.setTouchNever)
				.setValue(r.modeTactile)
				.onChange(async (v) => { r.modeTactile = v as Reglages['modeTactile']; await this.plugin.sauver() }))

		new Setting(containerEl)
			.setName(t.setReleaseNotesName)
			.setDesc(t.setReleaseNotesDesc)
			.addToggle((tog) => tog.setValue(r.showReleaseNotes)
				.onChange(async (v) => { r.showReleaseNotes = v; await this.plugin.sauver() }))

		new Setting(containerEl).setName(t.setShortcutsHeading).setHeading()
		const liste = containerEl.createEl('ul')
		for (const ligne of t.setShortcutsList) liste.createEl('li', { text: ligne })

		new Setting(containerEl).setName(t.setTouchHeading).setHeading()
		const doigt = containerEl.createEl('ul')
		for (const ligne of t.setTouchList) doigt.createEl('li', { text: ligne })
	}
}
