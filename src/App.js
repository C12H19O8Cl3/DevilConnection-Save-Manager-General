import JSZip from 'jszip';
import {
  Markdown,
  LOOP_SUBTITLE,
  COLLECTION_METRICS,
  FSA2FS,
  PAGE_ORDER,
  PHOTO_PAGE_SIZE,
  collectionPreviewPaths,
  resPaths,
  stat,
  info,
  errorDialog,
  htmlDialog,
  welcomeDialog,
  nextFrame,
  getValueDisplay,
} from './js/context.js';
import {
  VARIABLE_SAVE_FILES,
  isSameSaveData,
  setEditedVariable,
  decodeSaveData,
  encodeSaveData,
} from './js/save-file.js';
import {
  USAGE_DOCUMENT_PATH,
  fetchDocumentList,
  fetchDocumentMarkdown,
} from './js/documents.js';

const MESSAGE_TYPES = ['success', 'fail', 'info'];
const MESSAGE_DEFAULT_DURATION = 3000;
const MESSAGE_MAX_COUNT = 5;
const WELCOME_DISMISSED_KEY = 'devilConnectionSaveManager.welcomeDismissed';
const RISK_ORDER = ['low', 'medium', 'high', 'critical'];

/** 等待用户在冲突弹窗中确认的变量保存请求 */
let pendingVariableSave = null;

function getErrorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);
}

function collectionHasItem(values, item) {
  if (!Array.isArray(values)) return false;
  const identities = [item.id, item.name, item.displayName];
  if (item.id !== undefined) identities.push(`END${item.id}`);
  return values.some(value =>
    identities.some(identity => identity !== undefined && String(value) === String(identity))
  );
}

export default {
  data() {
    return {
      stat: stat,
      info: info,
      errorDialog: errorDialog,
      htmlDialog: htmlDialog,
      welcomeDialog: welcomeDialog,
      messages: [],
      nextMessageId: 1,
      messageTimers: {},
      messageLayouts: {},
      sfEditor: {
        open: false,
        name: '',
        type: '',
        riskLevel: 'low',
        detailedDescription: '',
        value: '',
        error: '',
        saving: false
      },
      fEditor: {
        open: false,
        name: '',
        type: '',
        riskLevel: 'low',
        detailedDescription: '',
        value: '',
        error: '',
        saving: false
      },
      saveConflict: {
        open: false,
        busy: false,
        fileName: '',
        variableName: '',
        error: ''
      },
      emptyImg: resPaths.noSaveCover,
      photoPreview: {
        open: false,
        src: '',
        date: ''
      },
      collectionDetails: {
        open: false,
        key: '',
        title: '',
        items: []
      },
      zipExport: {
        open: false,
        stage: 'confirm',
        currentIndex: 0,
        currentFile: '',
        total: 0
      },
      documents: {
        items: [],
        listLoaded: false,
        listLoading: false,
        listError: '',
        selectedPath: '',
        loading: false,
        renderedContent: '',
        error: ''
      },
      documentRequestId: 0,
      pageTransitionName: 'page-forward'
    };
  },
  mounted() {
    const dialog = this.$refs.errorDialog;
    if (this.errorDialog.open && dialog && !dialog.open) {
      dialog.showModal();
    }
    this.initWelcome();
  },
  beforeUnmount() {
    this.clearMessages();
  },
  watch: {
    'stat.currentPage'(next, prev) {
      // 向右切换时内容从右侧进入，向左切换时反向
      const from = PAGE_ORDER.indexOf(prev);
      const to = PAGE_ORDER.indexOf(next);
      this.pageTransitionName = to < from ? 'page-backward' : 'page-forward';
      if (next === 'editor-documents') {
        this.loadDocumentList();
      }
    },
    'sfEditor.open'(open) {
      const dialog = this.$refs.sfEditorDialog;
      if (!dialog) return;

      if (open && !dialog.open) {
        dialog.showModal();
      }
      else if (!open && dialog.open) {
        dialog.close();
      }
    },
    'fEditor.open'(open) {
      const dialog = this.$refs.fEditorDialog;
      if (!dialog) return;

      if (open && !dialog.open) {
        dialog.showModal();
      }
      else if (!open && dialog.open) {
        dialog.close();
      }
    },
    'errorDialog.open'(open) {
      const dialog = this.$refs.errorDialog;
      if (!dialog) return;

      if (open && !dialog.open) {
        dialog.showModal();
      }
      else if (!open && dialog.open) {
        dialog.close();
      }
    },
    'htmlDialog.open'(open) {
      const dialog = this.$refs.htmlDialog;
      if (!dialog) return;

      if (open && !dialog.open) {
        dialog.showModal();
      }
      else if (!open && dialog.open) {
        dialog.close();
      }
    },
    'welcomeDialog.open'(open) {
      const dialog = this.$refs.welcomeDialog;
      if (!dialog) return;

      if (open && !dialog.open) {
        dialog.showModal();
      }
      else if (!open && dialog.open) {
        dialog.close();
      }
    },
    'photoPreview.open'(open) {
      const dialog = this.$refs.photoPreviewDialog;
      if (!dialog) return;

      if (open && !dialog.open) {
        dialog.showModal();
      }
      else if (!open && dialog.open) {
        dialog.close();
      }
    },
    'collectionDetails.open'(open) {
      const dialog = this.$refs.collectionDetailsDialog;
      if (!dialog) return;

      if (open && !dialog.open) {
        dialog.showModal();
      }
      else if (!open && dialog.open) {
        dialog.close();
      }
    },
    'zipExport.open'(open) {
      const dialog = this.$refs.zipExportDialog;
      if (!dialog) return;

      if (open && !dialog.open) {
        dialog.showModal();
      }
      else if (!open && dialog.open) {
        dialog.close();
      }
    },
    'saveConflict.open'(open) {
      const dialog = this.$refs.saveConflictDialog;
      if (!dialog) return;

      if (open && !dialog.open) {
        dialog.showModal();
      }
      else if (!open && dialog.open) {
        dialog.close();
      }
    }
  },
  computed: {
    sf() {
      return this.stat.savObjects['DevilConnection_sf.sav'];
    },
    sfCategories() {
      return [...new Set(Object.values(this.info.sfInfo).map(variable => variable.category))];
    },
    fCategories() {
      return [...new Set(Object.values(this.info.fInfo).map(variable => variable.category))];
    },
    filteredSFCategories() {
      return this.sfCategories.filter(category => this.getSortedSFKeys(category).length > 0);
    },
    filteredFCategories() {
      return this.fCategories.filter(category => this.getSortedFKeys(category).length > 0);
    },
    /**
     * `edit:safe|caution => safe和caution都搜`
     */
    searchKeys() {
      const raw = this.stat.searchContent.trim();
      const texts = [];
      const tags = {};
      if (raw === '') return { texts, tags };
      for (const token of raw.split(/\s+/)) {
        const colonIndex = token.indexOf(':');
        if (colonIndex <= 0) {
          texts.push(token);
          continue;
        }
        const tagKey = token.slice(0, colonIndex);
        const tagValues = token.slice(colonIndex + 1).split('|').filter(Boolean);
        if (!tagValues.length) continue;
        if (!tags[tagKey]) tags[tagKey] = [];
        for (const value of tagValues) {
          if (!tags[tagKey].includes(value)) tags[tagKey].push(value);
        }
      }
      return { texts, tags };
    },
    fSaveObjects() {
      return this.stat.savObjects['DevilConnection_tyrano_data.sav']?.data;
    },
    editingF() {
      return this.getFObject(this.stat.currentFNo - 1);
    },
    maxFPages() {
      return Math.ceil((this.fSaveObjects?.length ?? 0) / 6);
    },
    currentFPage: {
      get() {
        return this.stat._safeCurrentFPage;
      },
      set(newValue) {
        const max = this.maxFPages;
        if (!max || max <= 0) return;
        let v = ((newValue - 1) % max + max) % max + 1;
        this.stat._safeCurrentFPage = v;
      }
    },
    currentSaveNo() {
      return this.sf?.currentSaveNo;
    },
    activeSave() {
      const saves = this.fSaveObjects ?? [];
      const saveNo = this.currentSaveNo;
      const index = saveNo === null || saveNo === undefined || saveNo === ''
        ? -1
        : Number(saveNo);
      const current = Number.isInteger(index) && index >= 0 ? saves[index] : null;
      if (current?.current_order_index !== 0 && current?.stat?.f) return current;

      return [...saves]
        .filter(save => save && save.current_order_index !== 0 && save.stat?.f)
        .sort((a, b) => String(b.save_date ?? '').localeCompare(String(a.save_date ?? '')))[0] ?? null;
    },
    activeSaveF() {
      return this.activeSave?.stat?.f;
    },
    playerName() {
      return this.activeSaveF?.name || '未知玩家';
    },
    activeSaveDate() {
      return this.activeSave?.save_date ?? '';
    },
    activeSubtitle() {
      return LOOP_SUBTITLE[this.activeSaveF?.subtitleText] ?? '';
    },
    playerGender() {
      const gender = Number(this.activeSaveF?.seibetu);
      if (gender === 1) return '雄性';
      if (gender === 2) return '雌性';
      return '未记录';
    },
    neoComment() {
      return this.stat.savObjects['NEO.sav'];
    },
    runEndingItems() {
      return (this.info.collectedEndings ?? []).map(item => ({
        ...item,
        collected: collectionHasItem(this.sf?.endings, item)
      }));
    },
    globalEndingItems() {
      return (this.info.collectedEndings ?? []).map(item => ({
        ...item,
        collected: collectionHasItem(this.sf?.collectedEndings, item)
      }));
    },
    globalEndingCollectedCount() {
      return this.globalEndingItems.filter(item => item.collected).length;
    },
    runCharacterItems() {
      return (this.info.collectedCharacters ?? []).map(item => ({
        ...item,
        collected: collectionHasItem(this.sf?.characters, item)
      }));
    },
    runEndingProgress() {
      const completed = this.runEndingItems.filter(item => item.collected);
      const pending = this.runEndingItems.filter(item => !item.collected);
      return {
        key: 'endings',
        kicker: 'ENDING ARCHIVE',
        title: '本轮结局',
        current: completed.length,
        max: this.runEndingItems.length,
        percent: this.runEndingItems.length ? completed.length / this.runEndingItems.length * 100 : 0,
        completed,
        pending
      };
    },
    runCharacterProgress() {
      const completed = this.runCharacterItems.filter(item => item.collected);
      const pending = this.runCharacterItems.filter(item => !item.collected);
      return {
        key: 'characters',
        kicker: 'CHARACTER ARCHIVE',
        title: '本轮角色',
        current: completed.length,
        max: this.runCharacterItems.length,
        percent: this.runCharacterItems.length ? completed.length / this.runCharacterItems.length * 100 : 0,
        completed,
        pending
      };
    },
    omakeItems() {
      return (this.info.omakes ?? []).map(item => ({
        ...item,
        collected: collectionHasItem(this.sf?.omakes, item)
      }));
    },
    omakeCollectedCount() {
      return this.omakeItems.filter(item => item.collected).length;
    },
    omakeProgressPercent() {
      return this.omakeItems.length ? this.omakeCollectedCount / this.omakeItems.length * 100 : 0;
    },
    ngSceneItems() {
      return (this.info.ngScene ?? []).map(item => ({
        ...item,
        collected: collectionHasItem(this.sf?.ngScene, item),
        preview: collectionPreviewPaths[item.name] ?? ''
      }));
    },
    ngSceneCollectedCount() {
      return this.ngSceneItems.filter(item => item.collected).length;
    },
    collectionProgress() {
      const sf = this.sf;

      // 每个收集项各占一环，index=0为最外圈
      return COLLECTION_METRICS.map((metric, index) => {
        const current = Array.isArray(sf?.[metric.key]) ? Array.from(new Set(sf[metric.key])).length : 0;
        const max = this.info[metric.key]?.length ?? 0;
        const percent = max > 0 ? Math.min(current / max, 1) * 100 : 0;
        return { ...metric, index, current, max, percent };
      });
    },
    collectionList() {
      const isComplete = item => item.max > 0 && item.current >= item.max;
      return [...this.collectionProgress].sort((a, b) =>
        Number(isComplete(a)) - Number(isComplete(b))
      );
    },
    /** 总进度 */
    collectionTotal() {
      const total = this.collectionProgress.reduce((acc, item) => {
        acc.current += item.current;
        acc.max += item.max;
        return acc;
      }, { current: 0, max: 0 });

      total.percent = total.max > 0 ? total.current / total.max * 100 : 0;
      return total;
    },
    collectionTotalText() {
      return `${Math.round(this.collectionTotal.percent)}%`;
    },
    photos() {
      const savObjects = this.stat.savObjects;
      const photoIds = savObjects['DevilConnection_photo_ids.sav'];
      if (!photoIds) return null;
      const result = [];
      photoIds.forEach(entry => {
        const { id, date } = entry;
        result.push({
          thumb: savObjects[`DevilConnection_photo_${id}_thumb.sav`] ?? '',
          data: savObjects[`DevilConnection_photo_${id}.sav`] ?? '',
          date: date
        });
      });
      return result;
    },
    maxPhotoPages() {
      return Math.max(1, Math.ceil((this.photos?.length ?? 0) / PHOTO_PAGE_SIZE));
    },
    photoSlots() {
      const list = this.photos ?? [];
      const start = (this.stat.currentPhotoPage - 1) * PHOTO_PAGE_SIZE;
      return Array.from({ length: PHOTO_PAGE_SIZE }, (_, index) => list[start + index] ?? null);
    }
  },
  methods: {
    /**
     * 在修改消息列表之前，先记录当前所有在文档流中的消息的位置和尺寸。
     * 同一批移除多条消息时，前一条在 before-leave 中脱离文档流后会使后面的消息上移，
     * 所以不能等到 before-leave 时再逐个测量。
     */
    rememberMessageLayouts() {
      const elements = this.$refs.messageContainer?.querySelectorAll('.message-body:not(.message-leave-active)');
      if (!elements) return;

      elements.forEach(el => {
        const id = el.dataset.messageId;
        if (!id) return;
        const style = window.getComputedStyle(el);
        this.messageLayouts[id] = {
          top: `${el.offsetTop}px`,
          width: style.width,
          height: style.height,
        };
      });
    },
    /**
     * 离场前把消息的原始位置和尺寸固定到内联 CSS 变量上：
     * 离场元素会转为绝对定位，脱离文档流后容器可能收缩，若不固定会导致宽度塌陷、文本重排。
     * @param {HTMLElement} el 即将离场的消息元素
     */
    beforeMessageLeave(el) {
      const id = el.dataset.messageId;
      const layout = id ? this.messageLayouts[id] : null;
      if (id) delete this.messageLayouts[id];

      if (layout) {
        el.style.setProperty('--message-leave-top', layout.top);
        el.style.setProperty('--message-leave-width', layout.width);
        el.style.setProperty('--message-leave-height', layout.height);
        return;
      }

      const style = window.getComputedStyle(el);
      el.style.setProperty('--message-leave-top', `${el.offsetTop}px`);
      el.style.setProperty('--message-leave-width', style.width);
      el.style.setProperty('--message-leave-height', style.height);
    },
    /**
     * 在右上角显示一条通知，可同时显示多条（最多保留 5 条）。
     * @param {string} text 通知内容
     * @param {'success'|'fail'|'info'} [type='info'] 通知类型，未知类型按 info 处理
     * @param {number} [duration=3000] 自动关闭时间（毫秒）；小于等于 0 时保持显示，直到手动关闭
     * @returns {number|null} 通知 id，可用于 dismissMessage；内容为空时返回 null
     */
    showMessage(text, type = 'info', duration = MESSAGE_DEFAULT_DURATION) {
      const content = String(text ?? '').trim();
      if (!content) return null;

      const messageType = MESSAGE_TYPES.includes(type) ? type : 'info';
      const parsedDuration = Number(duration);
      const timeout = Number.isFinite(parsedDuration)
        ? Math.max(0, parsedDuration)
        : MESSAGE_DEFAULT_DURATION;

      while (this.messages.length >= MESSAGE_MAX_COUNT) {
        this.dismissMessage(this.messages[0].id);
      }

      const id = this.nextMessageId++;
      this.messages.push({ id, text: content, type: messageType, duration: timeout });

      if (timeout > 0) {
        this.messageTimers[id] = window.setTimeout(() => this.dismissMessage(id), timeout);
      }
      return id;
    },
    dismissMessage(id) {
      const timer = this.messageTimers[id];
      if (timer !== undefined) {
        window.clearTimeout(timer);
        delete this.messageTimers[id];
      }

      const index = this.messages.findIndex(message => message.id === id);
      if (index !== -1) {
        this.rememberMessageLayouts();
        this.messages.splice(index, 1);
      }
    },
    clearMessages() {
      if (this.messages.length) {
        this.rememberMessageLayouts();
      }
      Object.values(this.messageTimers).forEach(timer => window.clearTimeout(timer));
      this.messageTimers = {};
      this.messages = [];
    },
    showHtmlDialog(content, title = '') {
      this.htmlDialog.title = String(title ?? '');
      this.htmlDialog.content = String(content ?? '');
      this.htmlDialog.open = true;
    },
    isWelcomeDismissed() {
      try {
        return window.localStorage.getItem(WELCOME_DISMISSED_KEY) === '1';
      } catch {
        return false;
      }
    },
    initWelcome() {
      if (this.isWelcomeDismissed()) return;
      this.welcomeDialog.dontShowAgain = false;
      this.welcomeDialog.open = true;
    },
    dismissWelcome() {
      if (this.welcomeDialog.dontShowAgain) {
        try {
          window.localStorage.setItem(WELCOME_DISMISSED_KEY, '1');
        } catch {
          // localStorage 不可用时仅本次会话生效
        }
      }
      this.welcomeDialog.open = false;
    },
    async openTutorialFromWelcome() {
      this.dismissWelcome();
      try {
        const markdown = await fetchDocumentMarkdown(USAGE_DOCUMENT_PATH);
        this.showHtmlDialog(
          `<div class="documents-markdown">${Markdown.render(markdown)}</div>`,
          '使用教程'
        );
      } catch (error) {
        this.showHtmlDialog(
          `<p class="documents-error" role="alert">教程加载失败：${escapeHtml(getErrorMessage(error))}</p>
           <p>请检查网络连接后重试，或关闭弹窗后从「文档」页面重新打开。</p>`,
          '使用教程'
        );
      }
    },
    getSortedSFKeys(category) {
      return this.sortAndFilter(this.info.sfInfo, category);
    },
    getSortedFKeys(category) {
      return this.sortAndFilter(this.info.fInfo, category);
    },
    sortAndFilter(variables, category) {
      const { texts = [], tags = {} } = this.searchKeys ?? {};
      const textQueries = texts.map(text => text.toLowerCase());
      const tagQueries = Object.entries(tags).filter(([, values]) => values.length > 0);

      const keys = Object.keys(variables).filter(key => {
        const variable = variables[key];
        if (variable.category !== category) return false;
        if (!textQueries.length && !tagQueries.length) return true;
        if (!textQueries.every(text =>  
          key.toLowerCase().includes(text) ||
          String(variables[key]?.description).toLowerCase().includes(text) ||
          String(variables[key]?.detailedDescription).toLowerCase().includes(text)
        )) return false;

        const variableTags = Array.isArray(variable.tags) ? variable.tags : [];
        return tagQueries.every(([tagKey, tagValues]) =>
          variableTags.some(varTag => {
            const colonIndex = varTag.indexOf(':');
            if (colonIndex <= 0) return false;
            return varTag.slice(0, colonIndex) === tagKey &&
              tagValues.includes(varTag.slice(colonIndex + 1));
          })
        );
      });

      if (this.stat.sortKey === 'alphabetical') {
        return keys.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
      }
      if (this.stat.sortKey === 'riskLevel') {
        const riskRank = riskLevel => {
          const index = RISK_ORDER.indexOf(riskLevel);
          return index === -1 ? RISK_ORDER.length : index;
        };
        return keys.sort((a, b) =>
          riskRank(variables[a].riskLevel) - riskRank(variables[b].riskLevel)
        );
      }

      return keys.sort((a, b) => {
        const orderA = variables[a].order;
        const orderB = variables[b].order;
        const aFinite = Number.isFinite(orderA);
        const bFinite = Number.isFinite(orderB);
        if (aFinite && bFinite) return orderA - orderB;
        if (aFinite !== bFinite) return aFinite ? -1 : 1;
        return 0;
      });
    },
    getValueDisplay,
    openSFEditPanel(name) {
      this.openVariableEditPanel('sf', name);
    },
    openFEditPanel(name) {
      this.openVariableEditPanel('f', name);
    },
    openVariableEditPanel(source, name) {
      const editor = source === 'sf' ? this.sfEditor : this.fEditor;
      const target = source === 'sf' ? this.sf : this.editingF;
      const variableInfo = source === 'sf' ? this.info.sfInfo[name] : this.info.fInfo[name];
      if (!target || !variableInfo) return;

      const currentValue = target[name];
      let value;

      if (variableInfo.type === 'boolean') {
        value = Boolean(currentValue);
      }
      else if (variableInfo.type === 'number-switch') {
        value = String(currentValue ?? 0);
      }
      else if (variableInfo.type === 'number' || variableInfo.type === 'string') {
        value = currentValue ?? '';
      }
      else {
        value = JSON.stringify(currentValue, null, 2) ?? '';
      }

      editor.name = name;
      editor.type = variableInfo.type;
      editor.riskLevel = variableInfo.riskLevel;
      editor.detailedDescription = variableInfo.detailedDescription;
      editor.value = value;
      editor.error = '';
      editor.saving = false;
      editor.open = true;
      this.$nextTick(() => {
        const input = this.$refs[source === 'sf' ? 'sfEditorInput' : 'fEditorInput'];
        if (input) input.focus();
      });
    },
    closeSFEditPanel() {
      if (this.sfEditor.saving) return;
      this.sfEditor.open = false;
    },
    closeFEditPanel() {
      if (this.fEditor.saving) return;
      this.fEditor.open = false;
    },
    saveSFVariableEdit() {
      return this.saveVariableEdit('sf');
    },
    saveFVariableEdit() {
      return this.saveVariableEdit('f');
    },
    getVariableEditor(source) {
      return source === 'sf' ? this.sfEditor : this.fEditor;
    },
    getSaveFileSystem() {
      return this.stat.fsAvailable && window.fs ? window.fs : null;
    },
    getSaveFilePath(fileName) {
      return `${window.ROOT_DIR || '.'}/_storage/${fileName}`;
    },
    async readSaveData(fs, path, fileName) {
      let raw;
      try {
        raw = await fs.readFile(path, { encoding: 'utf-8' });
      } catch (error) {
        throw new Error(`读取 ${fileName} 失败：${getErrorMessage(error)}`);
      }
      try {
        return decodeSaveData(raw);
      } catch (error) {
        throw new Error(`解析 ${fileName} 失败：${getErrorMessage(error)}`);
      }
    },
    async writeSaveData(fs, path, data) {
      let raw;
      try {
        raw = encodeSaveData(data);
      } catch (error) {
        throw new Error(`序列化存档数据失败：${getErrorMessage(error)}`);
      }
      try {
        await fs.writeFile(path, raw, { encoding: 'utf-8' });
      } catch (error) {
        throw new Error(`写入存档文件失败：${getErrorMessage(error)}`);
      }
    },
    async writeEditedSave(fs, path, diskData, edit) {
      setEditedVariable(diskData, edit.source, edit);
      await this.writeSaveData(fs, path, diskData);
      // 写盘成功后再用合并后的数据替换内存，避免盘内新进度被旧内存覆盖
      this.stat.savObjects[edit.fileName] = diskData;
    },
    async saveVariableEdit(source) {
      const editor = this.getVariableEditor(source);
      if (editor.saving) return;

      const { name, type, value } = editor;
      const hasTarget = source === 'sf' ? Boolean(this.sf) : Boolean(this.editingF);
      if (!hasTarget) {
        editor.error = '当前变量所属的存档不存在，无法保存。';
        return;
      }
      let updatedValue;

      try {
        if (type === 'boolean') {
          updatedValue = value;
        }
        else if (type === 'number-switch') {
          updatedValue = Number(value);
        }
        else if (type === 'number') {
          if (String(value).trim() === '') throw new Error('请输入数字');
          updatedValue = Number(value);
          if (!Number.isFinite(updatedValue)) throw new Error('请输入有效数字');
        }
        else if (type === 'string') {
          updatedValue = value;
        }
        else {
          updatedValue = JSON.parse(value);
          if (type === 'array' && !Array.isArray(updatedValue)) {
            throw new Error('请输入合法的 JSON 数组');
          }
          if (
            type === 'object' && (
              updatedValue === null ||
              Array.isArray(updatedValue) ||
              typeof updatedValue !== 'object'
            )
          ) {
            throw new Error('请输入合法的 JSON 对象');
          }
        }
      } catch (error) {
        editor.error = error.message;
        return;
      }

      editor.error = '';
      const fileName = VARIABLE_SAVE_FILES[source];
      const edit = {
        source,
        fileName,
        slotIndex: source === 'f' ? this.stat.currentFNo - 1 : -1,
        name,
        value: updatedValue,
      };
      const fs = this.getSaveFileSystem();

      // ZIP 模式没有磁盘写入权限，只更新页面内存
      if (!fs) {
        try {
          setEditedVariable(this.stat.savObjects[fileName], source, edit);
        } catch (error) {
          editor.error = getErrorMessage(error);
          return;
        }
        editor.open = false;
        this.showMessage('已保存到内存，请导出 ZIP 后覆盖原存档。', 'success');
        return;
      }

      editor.saving = true;
      try {
        const path = this.getSaveFilePath(fileName);
        const diskData = await this.readSaveData(fs, path, fileName);

        if (isSameSaveData(diskData, this.stat.savObjects[fileName])) {
          await this.writeEditedSave(fs, path, diskData, edit);
          editor.open = false;
          this.showMessage('保存成功。', 'success');
          return;
        }

        pendingVariableSave = { edit, path };
        // 先收起编辑弹窗，冲突确认弹窗确认或取消后再决定是否回到编辑
        editor.open = false;
        this.saveConflict.fileName = fileName;
        this.saveConflict.variableName = name;
        this.saveConflict.error = '';
        this.saveConflict.busy = false;
        this.saveConflict.open = true;
      } catch (error) {
        editor.error = getErrorMessage(error);
        this.showMessage(editor.error, 'fail');
      } finally {
        editor.saving = false;
      }
    },
    async confirmSaveConflict() {
      if (this.saveConflict.busy || !pendingVariableSave) return;

      const { edit, path } = pendingVariableSave;
      const editor = this.getVariableEditor(edit.source);
      this.saveConflict.busy = true;
      this.saveConflict.error = '';

      try {
        const fs = this.getSaveFileSystem();
        if (!fs) throw new Error('当前无法写入存档文件，请重新选择游戏文件夹。');

        // 用户可能刚关闭游戏，重新读取一次，以盘内最新的数据为基础合并本次修改
        const diskData = await this.readSaveData(fs, path, edit.fileName);
        await this.writeEditedSave(fs, path, diskData, edit);

        pendingVariableSave = null;
        this.saveConflict.open = false;
        editor.open = false;
        this.showMessage('保存成功。', 'success');
      } catch (error) {
        this.saveConflict.error = getErrorMessage(error);
      } finally {
        this.saveConflict.busy = false;
      }
    },
    async cancelSaveConflict() {
      if (this.saveConflict.busy) return;
      const pending = pendingVariableSave;
      pendingVariableSave = null;
      this.saveConflict.open = false;
      if (!pending) return;

      await this.$nextTick();
      const editor = this.getVariableEditor(pending.edit.source);
      editor.open = true;
      await this.$nextTick();
      const input = this.$refs[pending.edit.source === 'sf' ? 'sfEditorInput' : 'fEditorInput'];
      if (input) input.focus();
    },
    openPhotoPreview(photo) {
      if (!photo) return;
      this.photoPreview.src = photo.data;
      this.photoPreview.date = photo.date;
      this.photoPreview.open = true;
    },
    isCollectionComplete(item) {
      return item.max > 0 && item.current >= item.max;
    },
    isCollectionItemCollected(item) {
      const collected = this.sf?.[this.collectionDetails.key];
      return collectionHasItem(collected, item);
    },
    openCollectionItem(item) {
      /*if (this.isCollectionComplete(item)) {
        return;
      }*/

      const items = this.info[item.key];
      if (!Array.isArray(items)) {
        throw new Error(`Collection metadata is missing for "${item.key}".`);
      }

      this.collectionDetails.key = item.key;
      this.collectionDetails.title = item.label;
      this.collectionDetails.items = [...items].sort((a, b) =>
        Number(this.isCollectionItemCollected(a)) - Number(this.isCollectionItemCollected(b))
      );
      this.collectionDetails.open = true;
    },
    downloadPhotoPreview() {
      const { src, date } = this.photoPreview;
      if (!src) return;

      const mimeMatch = /^data:image\/([^;,]+)/i.exec(src);
      let ext = (mimeMatch?.[1] ?? 'png').toLowerCase().split('+')[0];
      if (ext === 'jpeg') ext = 'jpg';

      const safeDate = String(date ?? '').replace(/\D+/g, '-').replace(/^-+|-+$/g, '') || 'unknown';
      const downloadA = document.createElement('a');
      downloadA.href = src;
      downloadA.download = `photo_${safeDate}.${ext}`;
      downloadA.click();
    },
    getFObject(no) {
      return this.fSaveObjects ? this.fSaveObjects[no]?.stat?.f : undefined;
    },
    castNoToSaveIndex(no) {
      return (this.currentFPage - 1) * 6 + no - 1;
    },
    getFDisplayWithNo(no) {
      const result = {
        img: this.emptyImg,
        hasSave: false,
        saveHead: 'NO SAVE',
        process: 0,
        subtitle: '',
        date: ''
      };

      const fIdx = this.castNoToSaveIndex(no);
      const fSaveObject = this.fSaveObjects?.[fIdx];

      // 1) 越界或空槽
      if (!fSaveObject || fSaveObject.current_order_index === 0) return result;

      // 2) 防止 stat/f 缺失
      const f = fSaveObject.stat?.f;
      if (!f) return result;

      result.hasSave = true;

      if (fSaveObject.img_data.includes('thumb_kill')) {
        result.img = resPaths.killCover;
      } else {
        result.img = fSaveObject.img_data;
      }

      let loopType = '', day = 0;
      if (f.subtitle === 'bel') {
        loopType = '狂信徒';
        day = f.day;
        result.process = f.finished.length - 3 * f.day;
      }
      else if (f.day_epilogue) {
        loopType = '后日谈';
        day = f.day_epilogue;
        result.process = null;
      }
      else {
        loopType = '主线';
        day = f.day;
        result.process = f.finished.length - 3 * f.day;
      }
      result.saveHead = `${loopType} · 第${day}天`;
      result.subtitle = LOOP_SUBTITLE[f.subtitle];
      result.date = fSaveObject.save_date;
      return result;
    },
    async loadDocumentList() {
      if (this.documents.listLoading) return;
      if (this.documents.listLoaded) {
        if (!this.documents.selectedPath && this.documents.items.length) {
          await this.openDocument(this.documents.items[0]);
        }
        return;
      }

      this.documents.listLoading = true;
      this.documents.listError = '';
      try {
        const items = await fetchDocumentList();
        this.documents.items = items;
        this.documents.listLoaded = true;
        if (this.stat.currentPage === 'editor-documents' && !this.documents.selectedPath && items.length) {
          await this.openDocument(items[0]);
        }
      } catch (error) {
        this.documents.listError = `文档列表加载失败：${getErrorMessage(error)}（请检查网络后重新进入文档页）`;
      } finally {
        this.documents.listLoading = false;
      }
    },
    async openDocument(item) {
      const requestId = ++this.documentRequestId;
      this.documents.selectedPath = item.path;
      this.documents.loading = true;
      this.documents.renderedContent = '';
      this.documents.error = '';

      try {
        const markdown = await fetchDocumentMarkdown(item.path);
        if (requestId !== this.documentRequestId) return;
        this.documents.renderedContent = Markdown.render(markdown);
      } catch (error) {
        if (requestId !== this.documentRequestId) return;
        this.documents.error = `文档加载失败：${getErrorMessage(error)}`;
      } finally {
        if (requestId === this.documentRequestId) {
          this.documents.loading = false;
        }
      }
    },
    exportSave() {
      this.zipExport.stage = 'confirm';
      this.zipExport.open = true;
    },
    fallback2ZIP() {
      this.stat.fsAvailable = false;
      window.FSA2FS = null;
    },
    async generateZIP() {
      const ZIP = new JSZip();
      const sav = this.stat.savObjects;
      const entries = Object.keys(sav);
      this.zipExport.total = entries.length;
      this.zipExport.currentIndex = 0;
      this.zipExport.currentFile = '';
      this.zipExport.stage = 'progress';
      await nextFrame();

      for (let index = 0; index < entries.length; index++) {
        const entry = entries[index];
        this.zipExport.currentIndex = index + 1;
        this.zipExport.currentFile = entry;
        await nextFrame();
        const content = encodeURIComponent(JSON.stringify(sav[entry]));
        ZIP.file(entry, content);
      };
      this.zipExport.stage = 'compressing';
      await nextFrame();
      const blob = await ZIP.generateAsync({
        type: "blob",
        compression: "DEFLATE"
      });
      const downloadURL = URL.createObjectURL(blob);
      const downloadA = document.createElement('a');
      downloadA.href = downloadURL;
      downloadA.click();
      this.zipExport.stage = 'complete';
    },
    async onFileChange(e) {
      const uploadedFile = e.target.files[0];
      if (!uploadedFile.name.toLowerCase().endsWith('.zip')) {
        this.showMessage('请上传zip文件。', 'fail');
        return;
      }

      const zipObj = await new JSZip().loadAsync(uploadedFile);

      const fileNames = Object.keys(zipObj.files);

      for (const fileName of [
        'DevilConnection_sf.sav',
        'DevilConnection_tyrano_data.sav',
        'DevilConnection_photo_ids.sav'
      ]) {
        if (!fileNames.includes(fileName)) {
          this.showMessage('缺失文件：' + fileName, 'fail');
          return;
        }
      }

      for (const fileName of fileNames) {
        const raw = await zipObj.files[fileName].async('text');

        const content = decodeURIComponent(raw);
        // this.stat.savContents[fileName] = content;
        this.stat.savObjects[fileName] = JSON.parse(content);
        //console.log(this.stat.savObjects);
        this.stat.fileLoaded = true;
        this.stat.currentPage = 'home';
        this.stat.currentPhotoPage = 1;
      }

    },
    async loadFolder() {
      window.ROOT_DIR = '.';
      const fs = await FSA2FS.create().catch(() => false);
      if (!fs) {
        this.showMessage('获取文件权限失败。', 'fail');
        this.showMessage('是否切换到了其他窗口？', 'info');
        return;
      }
      window.fs = fs;

      const rootFileList = await fs.readdir(ROOT_DIR);
      if (!rootFileList.includes('_storage')) {
        this.showMessage('未找到_storage文件夹，请选择正确的游戏目录。', 'fail');
        return;
      }

      await this.reloadSave();

      this.stat.fileLoaded = true;
      this.stat.currentPage = 'home';
      this.stat.currentPhotoPage = 1;
    },

    async reloadSave() {
      const fileNames = await fs.readdir(`${ROOT_DIR}/_storage`);

      for (const fileName of [
        'DevilConnection_sf.sav',
        'DevilConnection_tyrano_data.sav',
        'DevilConnection_photo_ids.sav'
      ]) {
        if (!fileNames.includes(fileName)) {
          this.showMessage('缺失文件：' + fileName, 'fail');
          return;
        }
      }

      for (const fileName of fileNames) {
        const ROOT_DIR = window.ROOT_DIR;
        const fs = window.fs;

        try {
          //console.log('reading', fileName);

          if (!fileName.endsWith('.sav')) continue;

          const raw = await fs.readFile(
            `${ROOT_DIR}/_storage/${fileName}`,
            { encoding: 'utf-8' }
          );

          const content = decodeURIComponent(raw);
          // this.stat.savContents[fileName] = content;
          this.stat.savObjects[fileName] = JSON.parse(content);
          //console.log(this.stat.savObjects);
        } catch (err) {
          this.showMessage(`读取文件${fileName}时出错：\n${err}`, 'fail');
          return;
        };
      }
    }
  }
};
