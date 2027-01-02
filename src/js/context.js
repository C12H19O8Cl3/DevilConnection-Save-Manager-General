import MarkdownIt from 'markdown-it';
import * as Vue from 'vue';
import $ from 'jquery';

import FSA2FS from '../lib/fs/FSA2FS';

window.FSA2FS = FSA2FS.isAvailable ? FSA2FS : null;

export { FSA2FS };

export const Markdown = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true
});

export const TYPE_COLOR = {
  number: '#173c8c',
  string: '#0f612d',
  boolean: '#105868',
  'number-switch': '#105868',
  array: '#a40000',
  object: '#995804',
  mixed: '#313131',
  none: '#75726e'
};

export const TYPE_STRINGIFIER = {
  number: v => String(v),
  string: v => JSON.stringify(v),
  boolean: v => v ? '是' : '否',
  'number-switch': v => Boolean(v) ? '是' : '否',
  array: v => `[列表 | ${v?.length} 个条目]`,
  object: _ => '[字典]',
  mixed: _ => '[混合类型]',
  none: _ => '[未知类型]'
};

export const LOOP_SUBTITLE = {
  '': '',
  name: '<span>～真名的探索～</span>',
  end: '<span>～结局的探索～</span>',
  kanou: '<span>～可能性的探索～</span>',
  bel: '<span class="kill">～贝尔芬格的探索～</span>',
};

/** 相对当前模块解析静态资源，开发与构建后的路径都由 Vite 处理（URL 必须写成字面量才能被静态分析） */
export const resPaths = {
  sf: new URL('../assets/variable-data/sf.json', import.meta.url).href,
  f: new URL('../assets/variable-data/f.json', import.meta.url).href,
  collection: new URL('../assets/variable-data/collections.json', import.meta.url).href,
  killCover: new URL('../assets/images/kill.webp', import.meta.url).href,
  noSaveCover: new URL('../assets/images/no-save.png', import.meta.url).href
};

export const collectionPreviewPaths = {
  amo: new URL('../assets/images/home-collections/amo.webp', import.meta.url).href,
  BBB: new URL('../assets/images/home-collections/BBB.webp', import.meta.url).href,
  debi: new URL('../assets/images/home-collections/debi.webp', import.meta.url).href,
  DR: new URL('../assets/images/home-collections/DR.webp', import.meta.url).href,
  extra: new URL('../assets/images/home-collections/extra.webp', import.meta.url).href,
  geki: new URL('../assets/images/home-collections/geki.webp', import.meta.url).href,
  hade: new URL('../assets/images/home-collections/hade.webp', import.meta.url).href,
  koumori: new URL('../assets/images/home-collections/koumori.webp', import.meta.url).href,
  mane: new URL('../assets/images/home-collections/mane.webp', import.meta.url).href,
  naza: new URL('../assets/images/home-collections/naza.webp', import.meta.url).href,
  neodebi: new URL('../assets/images/home-collections/neodebi.webp', import.meta.url).href,
  yume_debi: new URL('../assets/images/home-collections/yume_debi.webp', import.meta.url).href,
  yume_kupya: new URL('../assets/images/home-collections/yume_kupya.webp', import.meta.url).href
};

export const CATEGORY_CN = {
  kill: '狂信徒相关',
  collection: '图鉴与收藏',
  loop: '周目与轮回',
  plotFlag: '剧情标记与杂项',
  system: '系统配置与设置',

  player:	'玩家信息',
  character: '角色与连结',
  countFlag: '计数变量',
  interaction: '角色互动标记',
  internal: '非周目的游戏机制',
  phrases: '角色台词标记',
  plotFlag: '用于差分的剧情标记',
  temporary: '临时的单次剧情标记',
  unknown: '未知用途的变量',
  photo:	'相机与照片'
};

export const TYPE_CN = {
  number: '数字',
  'number-switch': '数值开关',
  boolean: '开关',
  string: '字符串',
  array: '列表',
  object: '字典'
};

/** 主页圆环展示的收集项，max 取自 data/collections.json 中同名字段的长度 */
export const COLLECTION_METRICS = [
  { key: 'sticker', label: '贴纸', color: '#c16c6c' },
  { key: 'gallery', label: '画廊', color: '#e8bb6c' },
  { key: 'ngScene', label: '番外', color: '#dfe61e' },
  { key: 'collectedCharacters', label: '角色', color: '#7dc488' },
  { key: 'collectedEndings', label: '结局', color: '#8099fd' },
  { key: 'omakes', label: '小剧场', color: '#b67bec' },
];

/** 页面顺序，用于决定切换动画的方向（序号越小越靠左） */
export const PAGE_ORDER = ['home', 'sf', 'tyrano-save', 'f', 'runtime', 'editor-documents', 'about'];

/** 照片网格每页数量（4 列 × 3 行） */
export const PHOTO_PAGE_SIZE = 12;

export const stat = Vue.reactive({
  fileLoaded: false,
  fsAvailable: FSA2FS.isAvailable,
  searchContent: '',
  currentPage: null,
  currentFNo: 1,
  _safeCurrentFPage: 1,
  currentPhotoPage: 1,
  savObjects: {},
  // savContents: {},
  sortKey: 'default',
  savList: [],
});

export const info = Vue.reactive({
  sfInfo: {},
  fInfo: {},
  categoryCN: CATEGORY_CN,
  typeCN: TYPE_CN
});

export const errorDialog = Vue.reactive({
  open: false,
  details: []
});

export const htmlDialog = Vue.reactive({
  open: false,
  title: '',
  content: ''
});

export const welcomeDialog = Vue.reactive({
  open: false,
  dontShowAgain: false
});

export function nextFrame() {
  return new Promise(r => requestAnimationFrame(r));
};

export function clearPage() {
  $('.main-content').hide();
};

export function getValueDisplay(value, type) {
  if ((value === undefined) && type !== 'number-switch') {
    return `<span style='color:#555'>不存在该变量</span>`;
  }

  const stringifier = TYPE_STRINGIFIER[type] || (t => t);
  const content = stringifier(value);
  const color = TYPE_COLOR[type] || TYPE_COLOR.none;

  return `<span style='color:${color}'>${content}</span>`;
};

export function showHome() {
  const homeContainer = $('#home-container');
  const DOM = homeContainer[0];

  homeContainer.show();
};