// ==UserScript==
// @name         DSH CSS Inspector
// @namespace    local.dsh.css-inspector
// @version      0.22.0
// @description  DSH Web 官方 CSS 指针扫描 / Token 面板 / Stylus 导出原型
// @author       local
// @match        http://127.0.0.1:3080/*
// @match        http://localhost:3080/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

/*
 * DSH CSS Inspector / dsh-css-inspector.user.js
 * Copyright (C) 2026 刘俊彦（字镇朴）
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * 本文件是 DSH CSS Inspector 的一部分。
 * DSH CSS Inspector 是自由软件：你可以再分发之和/或依照自由软件基金会发布的
 * GNU Affero 通用公共许可证修改之，无论是版本 3 许可证，还是（按你的决定）
 * 任何以后版本。
 *
 * 发布 DSH CSS Inspector 是希望它能有用，但是并无保障；甚至连可销售和符合某个
 * 特定目的都不保证。请参看 GNU Affero 通用公共许可证，了解详情。
 *
 * 你应该随程序获得一份 GNU Affero 通用公共许可证的复本。如果没有，请看
 * LICENSE 或 <https://www.gnu.org/licenses/>。
 *
 * 正式许可证文本以 LICENSE 中的英文 GNU AGPL 为准。
 */

(function () {
  'use strict';

  if (window.__DSH_CSS_INSPECTOR__) return;

  const VERSION = '0.22.0';
  const HOST_ID = 'dsh-css-inspector-host';
  const OVERRIDE_STYLE_ID = 'dsh-css-inspector-overrides';
  const OUTLINE_STYLE_ID = 'dsh-css-inspector-outlines';
  const COMPONENT_OVERRIDE_STYLE_ID = 'dsh-css-inspector-component-overrides';
  const COMPONENT_OVERRIDES_STORAGE_KEY = 'dsh-css-inspector:component-overrides:v1';
  const ALIAS_STORAGE_KEY = 'dsh-css-inspector:aliases:v1';
  const FAVORITES_STORAGE_KEY = 'dsh-css-inspector:favorites:v1';
  const HISTORY_STORAGE_KEY = 'dsh-css-inspector:history:v1';
  const GROUP_ALIAS_STORAGE_KEY = 'dsh-css-inspector:group-aliases:v1';
  const PANEL_POS_STORAGE_KEY = 'dsh-css-inspector:panel-position:v1';
  const GROUP_ORDER_STORAGE_KEY = 'dsh-css-inspector:group-order:v1';
  const TOKEN_ORDER_STORAGE_KEY = 'dsh-css-inspector:token-order:v1';
  const CONFIGS_STORAGE_KEY = 'dsh-css-inspector:configs:v1';
  const DEFAULT_CONFIG_STORAGE_KEY = 'dsh-css-inspector:default-config:v1';
  const DENSITY_PRESETS = {
    compact: [
      { selector: 'html [class*="_markdown_"] h1, html [class*="_markdown_"] h2, html [class*="_markdown_"] h3', property: 'margin', value: '18px 0 8px', important: false },
      { selector: 'html [class*="_markdown_"] h4', property: 'margin', value: '10px 0', important: false },
      { selector: 'html [class*="_markdown_"] h1, html [class*="_markdown_"] h2, html [class*="_markdown_"] h3, html [class*="_markdown_"] h4', property: 'line-height', value: '1.25', important: true },
      { selector: 'html [class*="_markdown_"] p', property: 'margin', value: '8px 0', important: false },
      { selector: 'html [class*="_markdown_"] p, html [class*="_markdown_"] li', property: 'line-height', value: '1.45', important: false },
      { selector: 'html [class*="_markdown_"] :where(ul, ol)', property: 'margin', value: '8px 0', important: false },
      { selector: 'html [class*="_markdown_"] pre', property: 'margin', value: '8px 0', important: false },
      { selector: 'html [class*="_markdown_"] [class*="_banner_"]', property: 'padding', value: '5px 12px', important: true },
      { selector: 'html [class*="_markdown_"] [class*="_banner_"]', property: 'font', value: '10px/14px var(--dsw-font-family)', important: false },
      { selector: 'html [class*="_markdown_"] [class*="_block_"] :where(pre)', property: 'padding', value: '8px 12px', important: false },
    ],
    tight: [
      { selector: 'html [class*="_markdown_"] h1, html [class*="_markdown_"] h2, html [class*="_markdown_"] h3', property: 'margin', value: '12px 0 6px', important: false },
      { selector: 'html [class*="_markdown_"] h4', property: 'margin', value: '8px 0', important: false },
      { selector: 'html [class*="_markdown_"] h1, html [class*="_markdown_"] h2, html [class*="_markdown_"] h3, html [class*="_markdown_"] h4', property: 'line-height', value: '1.15', important: true },
      { selector: 'html [class*="_markdown_"] p', property: 'margin', value: '5px 0', important: false },
      { selector: 'html [class*="_markdown_"] p, html [class*="_markdown_"] li', property: 'line-height', value: '1.35', important: false },
      { selector: 'html [class*="_markdown_"] :where(ul, ol)', property: 'margin', value: '5px 0', important: false },
      { selector: 'html [class*="_markdown_"] pre', property: 'margin', value: '5px 0', important: false },
      { selector: 'html [class*="_markdown_"] [class*="_banner_"]', property: 'padding', value: '3px 10px', important: true },
      { selector: 'html [class*="_markdown_"] [class*="_banner_"]', property: 'font', value: '10px/12px var(--dsw-font-family)', important: false },
      { selector: 'html [class*="_markdown_"] [class*="_block_"] :where(pre)', property: 'padding', value: '6px 10px', important: false },
      { selector: 'html [class*="_markdown_"] [class*="_block_"]', property: '--dsl-code-block-content-font', value: 'var(--dsh-content-font-size, 14px)/calc(24px + var(--dsh-content-font-delta)) var(--ds-font-family-code)', important: true },
      { selector: 'html [class*="_markdown_"] [class*="_block_"] :where(pre)', property: 'font-size', value: 'var(--dsh-content-font-size, 14px)', important: true },
    ],
  };

  const TOKEN_TYPE_META = {
    color: { label: '色', className: 'is-color', title: '颜色' },
    font: { label: '字', className: 'is-font', title: '字体' },
    size: { label: '尺', className: 'is-size', title: '尺寸 / 像素' },
    shadow: { label: '影', className: 'is-shadow', title: '阴影 / 层级' },
    gradient: { label: '渐', className: 'is-gradient', title: '渐变' },
    number: { label: '数', className: 'is-number', title: '数值' },
    other: { label: '其', className: 'is-other', title: '其他' },
  };

  const state = {
    active: false,
    panelOpen: false,
    tab: 'tokens',
    hovered: null,
    selected: null,
    pointer: { x: 0, y: 0 },
    raf: 0,
    groups: [],
    groupMap: new Map(),
    rules: [],
    tokenMap: new Map(),
    tokenSeq: 0,
    overrides: new Map(),
    aliases: loadJSON(ALIAS_STORAGE_KEY, {}),
    groupAliases: loadJSON(GROUP_ALIAS_STORAGE_KEY, {}),
    groupOrder: loadStringList(GROUP_ORDER_STORAGE_KEY),
    tokenOrder: loadJSON(TOKEN_ORDER_STORAGE_KEY, {}),
    panelPosition: loadJSON(PANEL_POS_STORAGE_KEY, null),
    configs: loadJSON(CONFIGS_STORAGE_KEY, []),
    activeConfigId: '',
    defaultConfigId: loadJSON(DEFAULT_CONFIG_STORAGE_KEY, ''),
    directEdits: new Map(),
    directEditSeq: 0,
    componentOverrides: new Map(Object.entries(loadJSON(COMPONENT_OVERRIDES_STORAGE_KEY, {}))),
    densityPreset: '',
    densityPresetKeys: [],
    propertySearch: '',
    panelDrag: null,
    dragType: null,
    dragGroupId: null,
    dragTokenName: null,
    dragTokenGroupId: null,
    favorites: new Set(loadStringList(FAVORITES_STORAGE_KEY)),
    history: loadStringList(HISTORY_STORAGE_KEY),
    collectionFilter: 'all',
    search: '',
    hoverTimers: new WeakMap(),
    undoStack: [],
    redoStack: [],
    editBaseline: null,
    maxUndo: 80,
    syncDir: 'light2dark',
    syncLive: false,
    uiLeftDown: false,
    typeFilter: 'all',
    selectedTokens: new Set(),
    selectedTokensAll: new Set(),
    selectedTokensEffective: new Set(),
    selectedTokenRelation: 'self',
    refMode: 'all',
    selectedFilter: false,
    selectedHighlightTimer: null,
    selectedHighlightUntil: 0,
    selectedHighlightHidden: true,
    outlineAll: false,
    directEdit: false,
    resizeDrag: null,
    autoplayTimer: null,
    autoplayOn: false,
    autoplayIndex: -1,
    autoplayRows: [],
    tokenUsage: new Map(),
    tokenHighlightMap: new Map(),
    tokenHighlightTimer: null,
    hoverTokenTimer: null,
  };

  let ui = null;

  init();

  function init() {
    ui = createUI();
    applyPanelPosition();
    setPanelOpen(state.panelOpen);
    bindWindowEvents();
    bindUIEvents();
    buildCatalog();
    applyComponentOverrides();
    renderAll();
    exposeAPI();

    if (document.readyState !== 'complete') {
      window.addEventListener('load', () => {
        buildCatalog();
        renderAll();
      }, { once: true });
    }

    console.info('[DSH CSS Inspector] loaded', VERSION);
    setTimeout(() => {
      applyDefaultConfigOnBoot();
      maybeImportFromLocation();
    }, 0);
  }

  // ---------------------------------------------------------------------------
  // Storage / helpers
  // ---------------------------------------------------------------------------

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function loadStringList(key) {
    const value = loadJSON(key, []);
    return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      // ignore private mode / quota
    }
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isOfficialPluginId(id) {
    return typeof id === 'string' && id.startsWith('@deepseek-ai/');
  }

  function splitSelectorList(selector) {
    // MVP: handles the common comma case; avoids splitting inside (), [], strings.
    const result = [];
    let current = '';
    let depth = 0;
    let quote = null;
    for (let i = 0; i < selector.length; i += 1) {
      const ch = selector[i];
      if (quote) {
        current += ch;
        if (ch === quote && selector[i - 1] !== '\\') quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        current += ch;
        continue;
      }
      if (ch === '(' || ch === '[') depth += 1;
      if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
      if (ch === ',' && depth === 0) {
        if (current.trim()) result.push(current.trim());
        current = '';
        continue;
      }
      current += ch;
    }
    if (current.trim()) result.push(current.trim());
    return result;
  }

  function classifySelector(selector) {
    const lower = String(selector || '').toLowerCase();
    const dark = lower.includes('[data-ds-dark-theme]');
    const trimmed = lower.trim();
    let layer = 'other';
    if (/^(:root|html|html:root)(\s|$|,|:)/.test(trimmed)) {
      layer = 'root';
    } else if (/(^|,\s*)(html\s+)?body(\s|$|\.|#|\[|:|,)/.test(trimmed) || trimmed.startsWith('body')) {
      layer = 'body';
    }
    return { dark, layer };
  }

  function friendlyName(name) {
    const alias = state.aliases[name];
    if (alias && (alias.short || alias.zh || alias.en)) {
      return alias.short || alias.zh || alias.en;
    }
    return String(name)
      .replace(/^--dsw-/, '')
      .replace(/^--ds-/, '')
      .replace(/^--dsh-/, '')
      .replace(/^--dsh-/, '')
      .replace(/^--/, '');
  }

  function fullNameLabel(name) {
    const alias = state.aliases[name];
    const parts = [];
    if (alias && alias.zh) parts.push(alias.zh);
    if (alias && alias.en) parts.push(alias.en);
    if (alias && alias.short) parts.unshift(alias.short);
    return parts.length ? `${parts.join(' / ')}  (${name})` : name;
  }

  function friendlyGroupName(group) {
    if (!group) return '';
    const alias = state.groupAliases[group.id];
    if (alias) return alias.short || alias.zh || alias.en || group.label;
    return group.label;
  }

  function fullGroupLabel(group) {
    if (!group) return '';
    const alias = state.groupAliases[group.id] || {};
    const parts = [];
    if (alias.zh) parts.push(alias.zh);
    if (alias.en) parts.push(alias.en);
    if (alias.short) parts.unshift(alias.short);
    return parts.length ? `${parts.join(' / ')}  (${group.label})` : group.label;
  }

  function persistGroupAliases() {
    saveJSON(GROUP_ALIAS_STORAGE_KEY, state.groupAliases);
  }

  function editGroupAlias(groupId) {
    const group = state.groupMap.get(groupId);
    if (!group) return;
    const current = friendlyGroupName(group);
    const next = prompt(`栏目别名 / 翻译（${group.label}）`, current);
    if (next == null) return;
    const trimmed = next.trim();
    if (!trimmed || trimmed === group.label) {
      delete state.groupAliases[groupId];
    } else {
      state.groupAliases[groupId] = Object.assign({}, state.groupAliases[groupId], {
        short: trimmed,
        zh: trimmed,
      });
    }
    persistGroupAliases();
    renderTokenList();
  }

  function persistOrder() {
    saveJSON(GROUP_ORDER_STORAGE_KEY, state.groupOrder);
    saveJSON(TOKEN_ORDER_STORAGE_KEY, state.tokenOrder);
  }

  function orderedGroups() {
    const rank = new Map(state.groupOrder.map((id, index) => [id, index]));
    return state.groups.slice().sort((left, right) => {
      const rankLeft = rank.has(left.id) ? rank.get(left.id) : left.order + 1000;
      const rankRight = rank.has(right.id) ? rank.get(right.id) : right.order + 1000;
      return rankLeft - rankRight;
    });
  }

  function orderedTokenNames(groupId, names) {
    const order = state.tokenOrder[groupId] || [];
    const rank = new Map(order.map((name, index) => [name, index]));
    return names.slice().sort((left, right) => {
      const rankLeft = rank.has(left) ? rank.get(left) : (state.tokenMap.get(left)?.order || 0) + 100000;
      const rankRight = rank.has(right) ? rank.get(right) : (state.tokenMap.get(right)?.order || 0) + 100000;
      return rankLeft - rankRight;
    });
  }

  function onUIDragStart(event) {
    const groupHandle = event.target.closest && event.target.closest('[data-group-drag]');
    if (groupHandle) {
      state.dragType = 'group';
      state.dragGroupId = groupHandle.dataset.groupDrag;
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', 'group');
      }
      return;
    }

    const tokenHandle = event.target.closest && event.target.closest('[data-token-drag]');
    if (tokenHandle) {
      const row = tokenHandle.closest('.ve-token');
      const section = row && row.closest('.ve-group');
      if (!row || !section || !section.dataset.group) return;
      state.dragType = 'token';
      state.dragTokenName = tokenHandle.dataset.tokenDrag;
      state.dragTokenGroupId = section.dataset.group;
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', 'token');
      }
    }
  }

  function onUIDragover(event) {
    if (!state.dragType) return;
    if (state.dragType === 'group') {
      const section = event.target.closest && event.target.closest('.ve-group[data-group]');
      if (section) {
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
      }
      return;
    }

    if (state.dragType === 'token') {
      const row = event.target.closest && event.target.closest('.ve-token[data-token]');
      const section = row && row.closest('.ve-group[data-group]');
      if (row && section && section.dataset.group === state.dragTokenGroupId) {
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
      }
    }
  }

  function onUIDrop(event) {
    if (state.dragType === 'group') {
      const section = event.target.closest && event.target.closest('.ve-group[data-group]');
      if (!section || !state.dragGroupId) return;
      const targetId = section.dataset.group;
      if (targetId === state.dragGroupId) {
        onUIDragEnd();
        return;
      }
      event.preventDefault();
      const order = orderedGroups().map((group) => group.id);
      const from = order.indexOf(state.dragGroupId);
      const to = order.indexOf(targetId);
      if (from < 0 || to < 0) {
        onUIDragEnd();
        return;
      }
      order.splice(to, 0, order.splice(from, 1)[0]);
      state.groupOrder = order;
      persistOrder();
      onUIDragEnd();
      renderTokenList();
      ui.status.textContent = '栏目顺序已更新';
      return;
    }

    if (state.dragType === 'token') {
      const row = event.target.closest && event.target.closest('.ve-token[data-token]');
      const section = row && row.closest('.ve-group[data-group]');
      if (!row || !section || section.dataset.group !== state.dragTokenGroupId) return;
      event.preventDefault();
      const groupId = state.dragTokenGroupId;
      const group = state.groupMap.get(groupId);
      if (!group) {
        onUIDragEnd();
        return;
      }
      const names = orderedTokenNames(groupId, Array.from(group.tokens));
      const from = names.indexOf(state.dragTokenName);
      const to = names.indexOf(row.dataset.token);
      if (from < 0 || to < 0) {
        onUIDragEnd();
        return;
      }
      names.splice(to, 0, names.splice(from, 1)[0]);
      state.tokenOrder[groupId] = names;
      persistOrder();
      onUIDragEnd();
      renderTokenList();
      ui.status.textContent = 'Token 顺序已更新';
    }
  }

  function onUIDragEnd() {
    state.dragType = null;
    state.dragGroupId = null;
    state.dragTokenName = null;
    state.dragTokenGroupId = null;
  }

  function cssEscape(value) {
    if (window.CSS && typeof CSS.escape === 'function') return CSS.escape(String(value));
    return String(value).replace(/["\\]/g, '\\$&');
  }

  function generateElementSelector(element) {
    if (!element || element.nodeType !== 1) return '';
    const tag = element.tagName.toLowerCase();

    if (element.id) {
      const idSelector = `#${cssEscape(element.id)}`;
      try {
        if (document.querySelectorAll(idSelector).length === 1) return idSelector;
      } catch (_) {
        // continue
      }
    }

    const attrs = [
      'data-dsh-surface',
      'data-dsh-part',
      'data-dsh-plugin',
      'data-slot',
      'data-testid',
      'role',
      'aria-label',
    ];
    let base = tag;
    for (const attr of attrs) {
      const value = element.getAttribute(attr);
      if (!value) continue;
      base += `[${attr}="${cssEscape(value)}"]`;
    }
    try {
      if (base !== tag && document.querySelectorAll(base).length === 1) return base;
    } catch (_) {
      // continue
    }

    const classes = Array.from(element.classList || [])
      .filter((name) => name && !/^[0-9]/.test(name))
      .slice(0, 3);
    if (classes.length) {
      const classSelector = base + classes.map((name) => `.${cssEscape(name)}`).join('');
      try {
        if (document.querySelectorAll(classSelector).length === 1) return classSelector;
      } catch (_) {
        // continue
      }
    }

    const parts = [];
    let node = element;
    while (node && node.nodeType === 1 && node !== document.documentElement) {
      let part = node.tagName.toLowerCase();
      if (node.id) {
        part = `#${cssEscape(node.id)}`;
        parts.unshift(part);
        break;
      }
      const parent = node.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter((child) => child.tagName === node.tagName);
        if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(node) + 1})`;
      }
      parts.unshift(part);
      const candidate = parts.join(' > ');
      try {
        if (document.querySelectorAll(candidate).length === 1) return candidate;
      } catch (_) {
        // continue
      }
      node = parent;
    }
    return parts.join(' > ') || tag;
  }

  function recordDirectEdit(element, original) {
    if (!element || element.nodeType !== 1) return;
    let edit = state.directEdits.get(element);
    if (!edit) {
      pushUndoSnapshot();
      const rect = element.getBoundingClientRect();
      state.directEditSeq += 1;
      edit = {
        id: `de-${state.directEditSeq}`,
        element,
        selector: generateElementSelector(element),
        originalInlineWidth: original ? original.inlineWidth : element.style.getPropertyValue('width'),
        originalInlineHeight: original ? original.inlineHeight : element.style.getPropertyValue('height'),
        originalRectWidth: Math.round(rect.width),
        originalRectHeight: Math.round(rect.height),
        width: element.style.getPropertyValue('width'),
        height: element.style.getPropertyValue('height'),
      };
      state.directEdits.set(element, edit);
    } else {
      edit.width = element.style.getPropertyValue('width');
      edit.height = element.style.getPropertyValue('height');
    }
    renderChanges();
  }

  function resetDirectEditById(id) {
    for (const [element, edit] of state.directEdits.entries()) {
      if (edit.id !== id) continue;
      pushUndoSnapshot();
      if (edit.originalInlineWidth) element.style.width = edit.originalInlineWidth;
      else element.style.removeProperty('width');
      if (edit.originalInlineHeight) element.style.height = edit.originalInlineHeight;
      else element.style.removeProperty('height');
      state.directEdits.delete(element);
      scheduleHighlightUpdate();
      renderChanges();
      return;
    }
  }

  function resetAllDirectEdits() {
    if (!state.directEdits.size) return;
    if (!confirm(`清空 ${state.directEdits.size} 个直接编辑？`)) return;
    pushUndoSnapshot();
    for (const [element, edit] of Array.from(state.directEdits.entries())) {
      if (edit.originalInlineWidth) element.style.width = edit.originalInlineWidth;
      else element.style.removeProperty('width');
      if (edit.originalInlineHeight) element.style.height = edit.originalInlineHeight;
      else element.style.removeProperty('height');
    }
    state.directEdits.clear();
    scheduleHighlightUpdate();
    renderChanges();
    ui.status.textContent = '已清空直接编辑';
  }

  function describeDirectEdit(edit) {
    const size = `${edit.width || '—'} × ${edit.height || '—'}`;
    return `${edit.selector || '元素'}  ${size}`;
  }

  function resetCustomOrder() {
    state.groupOrder = [];
    state.tokenOrder = {};
    persistOrder();
    renderTokenList();
    ui.status.textContent = '已恢复官方顺序';
  }

  function persistConfigs() {
    saveJSON(CONFIGS_STORAGE_KEY, state.configs);
  }

  function persistDefaultConfig() {
    saveJSON(DEFAULT_CONFIG_STORAGE_KEY, state.defaultConfigId || '');
  }

  function updateConfigSelect() {
    if (!ui) return;
    const select = ui.root.querySelector('[data-role="config-select"]');
    if (!select) return;
    if (!Array.isArray(state.configs)) state.configs = [];
    select.innerHTML = '';
    const empty = document.createElement('option');
    empty.value = '';
    empty.textContent = '配置…';
    select.appendChild(empty);
    for (const config of state.configs) {
      const option = document.createElement('option');
      option.value = config.id;
      option.textContent = `${config.id === state.defaultConfigId ? '★ ' : ''}${config.name}`;
      select.appendChild(option);
    }
    select.value = state.activeConfigId || '';

    const button = ui.root.querySelector('[data-action="set-default-config"]');
    if (button) {
      const isDefault = Boolean(state.activeConfigId && state.activeConfigId === state.defaultConfigId);
      button.textContent = isDefault ? '取消默认' : '设为默认';
      button.classList.toggle('is-on', isDefault);
    }
  }

  function captureConfig(name) {
    return {
      id: `cfg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      createdAt: new Date().toISOString(),
      overrides: snapshotOverrides().overrides,
      componentOverrides: Array.from(state.componentOverrides.values()),
      aliases: JSON.parse(JSON.stringify(state.aliases || {})),
      groupAliases: JSON.parse(JSON.stringify(state.groupAliases || {})),
      groupOrder: [...state.groupOrder],
      tokenOrder: JSON.parse(JSON.stringify(state.tokenOrder || {})),
      favorites: Array.from(state.favorites),
      history: [...state.history],
    };
  }

  function saveCurrentConfig() {
    const name = prompt('配置名称', `配置 ${state.configs.length + 1}`);
    if (name == null) return;
    const trimmed = name.trim();
    if (!trimmed) return;
    const config = captureConfig(trimmed);
    state.configs.push(config);
    state.activeConfigId = config.id;
    persistConfigs();
    updateConfigSelect();
    ui.status.textContent = `已保存配置：${trimmed}`;
  }

  function setDefaultConfig() {
    const id = state.activeConfigId;
    if (!id) {
      ui.status.textContent = '请先选择一个配置';
      return;
    }
    if (state.defaultConfigId === id) {
      state.defaultConfigId = '';
      persistDefaultConfig();
      updateConfigSelect();
      ui.status.textContent = '已取消默认配置';
      return;
    }
    state.defaultConfigId = id;
    persistDefaultConfig();
    updateConfigSelect();
    const config = state.configs.find((item) => item.id === id);
    ui.status.textContent = `已设为默认配置：${config ? config.name : id}`;
  }

  function applyDefaultConfigOnBoot() {
    const id = state.defaultConfigId;
    if (!id) return;
    if (!Array.isArray(state.configs)) state.configs = [];
    const config = state.configs.find((item) => item.id === id);
    if (!config) {
      state.defaultConfigId = '';
      persistDefaultConfig();
      updateConfigSelect();
      return;
    }
    applyConfigById(id);
    if (ui && ui.status) ui.status.textContent = `已加载默认配置：${config.name}`;
  }

  function applyConfigById(id) {
    const config = state.configs.find((item) => item.id === id);
    if (!config) return;
    state.activeConfigId = id;

    state.overrides = new Map((config.overrides || []).map((item) => [item.name, { ...item }]));
    state.componentOverrides = new Map();
    for (const item of (config.componentOverrides || [])) {
      if (!item || typeof item.selector !== 'string' || typeof item.property !== 'string') continue;
      state.componentOverrides.set(componentOverrideKey(item.selector, item.property), { ...item });
    }
    state.aliases = config.aliases && typeof config.aliases === 'object' ? JSON.parse(JSON.stringify(config.aliases)) : {};
    state.groupAliases = config.groupAliases && typeof config.groupAliases === 'object' ? JSON.parse(JSON.stringify(config.groupAliases)) : {};
    state.groupOrder = Array.isArray(config.groupOrder) ? config.groupOrder.filter((item) => typeof item === 'string') : [];
    state.tokenOrder = config.tokenOrder && typeof config.tokenOrder === 'object' ? JSON.parse(JSON.stringify(config.tokenOrder)) : {};
    state.favorites = new Set(Array.isArray(config.favorites) ? config.favorites.filter((item) => typeof item === 'string') : []);
    state.history = Array.isArray(config.history) ? config.history.filter((item) => typeof item === 'string') : [];
    state.undoStack = [];
    state.redoStack = [];

    persistComponentOverrides();
    applyComponentOverrides();
    saveJSON(ALIAS_STORAGE_KEY, state.aliases);
    saveJSON(GROUP_ALIAS_STORAGE_KEY, state.groupAliases);
    persistFavorites();
    persistHistory();
    persistOrder();

    applyOverrides();
    renderAll();
    updateConfigSelect();
    ui.status.textContent = `已加载配置：${config.name}`;
  }

  function deleteCurrentConfig() {
    const id = state.activeConfigId;
    if (!id) {
      ui.status.textContent = '请先选择一个配置';
      return;
    }
    const config = state.configs.find((item) => item.id === id);
    if (!config) return;
    if (!confirm(`删除配置「${config.name}」？`)) return;
    state.configs = state.configs.filter((item) => item.id !== id);
    state.activeConfigId = '';
    if (state.defaultConfigId === id) {
      state.defaultConfigId = '';
      persistDefaultConfig();
    }
    persistConfigs();
    updateConfigSelect();
    ui.status.textContent = `已删除配置：${config.name}`;
  }

  function detectTokenType(token) {
    if (!token) return 'other';
    if (token.valueType) return token.valueType;
    const name = String(token.name || '').toLowerCase();
    const values = (token.defs || []).map((def) => String(def.value || '')).join(' ');
    const lower = values.toLowerCase();
    let type = 'other';

    if (name.includes('gradient') || /(linear|radial|conic)-gradient/.test(lower)) {
      type = 'gradient';
    } else if (name.includes('shadow') || name.includes('elevation') || /(^|\s)rgba?\([^)]*\)\s+-?\d/.test(lower)) {
      type = 'shadow';
    } else if (/(^|-)font(-|$)|font-family|font-weight|font-style/.test(name)) {
      type = /font-size|line-height/.test(name) ? 'size' : 'font';
    } else if (/(#(?:[0-9a-f]{3,8})\b|rgba?\(|hsla?\(|oklch\(|oklab\(|color-mix\(|color\()/i.test(values)
      || /(color|background|bg|border|label|brand|state|mask|selection|scrollbar)/.test(name)) {
      type = 'color';
    } else if (/(-?\d+(?:\.\d+)?(px|rem|em|%|vw|vh|vmin|vmax|ch))/.test(lower)
      || /(radius|size|spacing|padding|margin|gap|width|height|leading)/.test(name)) {
      type = 'size';
    } else if (/^\s*-?\d+(?:\.\d+)?\s*(px|rem|em|%|s|ms|deg|fr|vh|vw)?\s*$/.test(lower)) {
      type = 'number';
    }

    token.valueType = type;
    return type;
  }

  function tokenTypeMeta(token) {
    return TOKEN_TYPE_META[detectTokenType(token)] || TOKEN_TYPE_META.other;
  }

  // ---------------------------------------------------------------------------
  // UI
  // ---------------------------------------------------------------------------

  function createUI() {
    const host = document.createElement('div');
    host.id = HOST_ID;
    host.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:2147483647',
      'pointer-events:none',
      'font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif',
      'color:#e9edf2',
    ].join(';');

    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host{all:initial}
        *,*::before,*::after{box-sizing:border-box}
        .ve-toolbar{position:fixed;right:20px;bottom:20px;display:flex;align-items:center;gap:6px;padding:6px;border-radius:14px;background:rgba(22,25,31,.92);border:1px solid rgba(255,255,255,.12);box-shadow:0 12px 40px rgba(0,0,0,.35);pointer-events:auto;backdrop-filter:blur(10px);z-index:3}
        .ve-btn{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:#e9edf2;border-radius:9px;min-width:32px;height:32px;padding:0 9px;font-size:14px;cursor:pointer}
        .ve-btn:hover{background:rgba(255,255,255,.12)}
        .ve-btn.is-on{background:#3b82f6;border-color:#3b82f6}
        .ve-status{max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#aeb8c5;font-size:12px;padding:0 4px}
        .ve-highlight{position:fixed;display:block;pointer-events:none;z-index:2;border:1px solid #4d93f8;background:rgba(77,147,248,.18);box-shadow:0 0 0 1px rgba(255,255,255,.5) inset}
        .ve-highlight[hidden]{display:none}
        .ve-highlight.is-selected{border-color:#f59e0b;background:rgba(245,158,11,.12);box-shadow:0 0 0 1px rgba(245,158,11,.75) inset}
        .ve-label{position:absolute;left:0;top:-24px;padding:3px 7px;border-radius:6px;background:#1f2430;color:#dbe6f5;font-size:11px;white-space:nowrap;border:1px solid rgba(255,255,255,.12);max-width:70vw;overflow:hidden;text-overflow:ellipsis}
        .ve-token-highlights{position:fixed;inset:0;pointer-events:none;z-index:1}
        .ve-token-highlight-box{position:fixed;border:1px dashed #22d3ee;background:rgba(34,211,238,.12);border-radius:3px;pointer-events:none}
        .ve-token-highlight-label{position:absolute;left:0;top:-19px;padding:2px 5px;border-radius:5px;background:#123d45;color:#bff7ff;border:1px solid rgba(34,211,238,.45);font-size:10px;white-space:nowrap;max-width:60vw;overflow:hidden;text-overflow:ellipsis}
        .ve-panel{position:fixed;top:14px;right:14px;bottom:74px;width:390px;max-width:calc(100vw - 28px);display:flex;flex-direction:column;background:rgba(18,21,27,.96);border:1px solid rgba(255,255,255,.14);border-radius:16px;box-shadow:0 22px 70px rgba(0,0,0,.45);pointer-events:auto;overflow:hidden;z-index:4;backdrop-filter:blur(14px)}
        .ve-panel[hidden]{display:none}
        .ve-panel-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-bottom:1px solid rgba(255,255,255,.09)}
        .ve-title{font-size:13px;font-weight:650;letter-spacing:.01em;color:#f2f6fb;display:flex;align-items:center;min-width:0}
        .ve-drag-handle{cursor:grab;user-select:none;color:#8b96a5;margin-right:6px;font-size:14px;line-height:1}
        .ve-panel.is-dragging .ve-drag-handle{cursor:grabbing}
        .ve-panel.is-dragging{transition:none}
        .ve-version{font-size:10px;color:#8b96a5;font-weight:400;margin-left:4px}
        .ve-head-actions{display:flex;gap:6px}
        .ve-tabs{display:flex;gap:4px;padding:8px;border-bottom:1px solid rgba(255,255,255,.08);overflow:auto}
        .ve-tab{border:0;background:transparent;color:#aeb8c5;border-radius:8px;padding:6px 9px;font-size:12px;cursor:pointer;white-space:nowrap}
        .ve-tab:hover{background:rgba(255,255,255,.07);color:#e9edf2}
        .ve-tab.is-active{background:rgba(77,147,248,.22);color:#cfe0ff}
        .ve-panel-body{flex:1;min-height:0;display:flex;flex-direction:column}
        .ve-pane{display:none;flex:1;min-height:0;flex-direction:column}
        .ve-pane.is-active{display:flex}
        .ve-tools{display:flex;gap:6px;padding:8px;border-bottom:1px solid rgba(255,255,255,.08);flex-wrap:wrap}
        .ve-search{flex:1;min-width:130px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);color:#e9edf2;border-radius:8px;padding:7px 9px;font-size:12px;outline:none}
        .ve-search:focus{border-color:#4d93f8}
        .ve-num{width:62px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);color:#e9edf2;border-radius:8px;padding:6px 5px;font-size:10px;outline:none}
        .ve-num:focus{border-color:#4d93f8}
        .ve-list{flex:1;overflow:auto;padding:8px 8px 16px}
        .ve-empty{color:#8b96a5;font-size:12px;line-height:1.6;padding:12px}
        .ve-group{margin:8px 0;border:1px solid rgba(255,255,255,.08);border-radius:11px;overflow:hidden;background:rgba(255,255,255,.02)}
        .ve-group-head{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:8px 10px;border:0;background:rgba(255,255,255,.04);color:#dbe6f5;cursor:pointer;font-size:12px;text-align:left}
        .ve-group-head:hover{background:rgba(255,255,255,.08)}
        .ve-group-title{font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .ve-group-count{color:#8b96a5;font-size:11px;flex:none}
        .ve-group-body{padding:4px 6px 6px}
        .ve-group.is-collapsed .ve-group-body{display:none}
        .ve-token{display:grid;grid-template-columns:minmax(0,1fr) minmax(150px,1.2fr);gap:6px;align-items:center;padding:5px 6px;border-radius:7px}
        .ve-token:hover{background:rgba(255,255,255,.06)}
        .ve-token-name{font-size:11px;color:#c9d4e2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:context-menu}
        .ve-token-name small{display:block;color:#748092;font-size:9px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .ve-type-badge{display:inline-block;min-width:14px;height:14px;line-height:14px;text-align:center;border-radius:4px;font-size:9px;font-weight:700;color:#111;margin-right:4px;padding:0 2px;vertical-align:1px}
        .ve-type-badge.is-color{background:#f59e0b}
        .ve-type-badge.is-font{background:#a78bfa}
        .ve-type-badge.is-size{background:#34d399}
        .ve-type-badge.is-shadow{background:#94a3b8}
        .ve-type-badge.is-gradient{background:#22d3ee}
        .ve-type-badge.is-number{background:#facc15}
        .ve-type-badge.is-other{background:#64748b;color:#eef2f7}
        .ve-filter-tags{display:flex;width:100%;flex-wrap:wrap;gap:3px}
        .ve-type-filter{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:#aeb8c5;border-radius:6px;padding:3px 6px;font-size:10px;cursor:pointer}
        .ve-type-filter:hover{background:rgba(255,255,255,.1);color:#e9edf2}
        .ve-type-filter.is-active{background:rgba(77,147,248,.24);border-color:rgba(77,147,248,.55);color:#dbe9ff}
        .ve-type-filter:disabled{opacity:.45;cursor:default}
        .ve-scope-filter.is-active{background:rgba(245,158,11,.22);border-color:rgba(245,158,11,.55);color:#ffe6bf}
        .ve-scope-filter.is-active::after{content:' 🔒'}
        .ve-ref-mode{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:#aeb8c5;border-radius:6px;padding:3px 6px;font-size:10px;cursor:pointer}
        .ve-ref-mode:hover{background:rgba(255,255,255,.1);color:#e9edf2}
        .ve-ref-mode.is-active{background:rgba(34,197,94,.18);border-color:rgba(34,197,94,.5);color:#d9ffe6}
        .ve-collection-filter{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:#aeb8c5;border-radius:6px;padding:3px 6px;font-size:10px;cursor:pointer}
        .ve-collection-filter:hover{background:rgba(255,255,255,.1);color:#e9edf2}
        .ve-collection-filter.is-active{background:rgba(245,158,11,.18);border-color:rgba(245,158,11,.5);color:#ffe6bf}
        .ve-drag-dot,.ve-token-drag{display:inline-block;cursor:grab;user-select:none;color:#5f6b7a;font-size:11px;line-height:1;margin-right:3px}
        .ve-drag-dot:hover,.ve-token-drag:hover{color:#cbd5e1}
        .ve-drag-dot:active,.ve-token-drag:active{cursor:grabbing}
        .ve-token-drag{vertical-align:1px}
        .ve-fav{display:inline-block;min-width:12px;cursor:pointer;color:#748092;margin-right:3px;font-size:11px;vertical-align:1px}
        .ve-fav:hover{color:#fbbf24}
        .ve-fav.is-fav{color:#fbbf24}
        .ve-lock-banner{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:2px 4px 8px;padding:6px 8px;border-radius:8px;background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.35);color:#ffe6bf;font-size:11px}
        .ve-lock-banner .ve-mini{background:rgba(245,158,11,.16);border-color:rgba(245,158,11,.35);color:#ffe6bf}
        .ve-group.is-locked{border-color:rgba(245,158,11,.35)}
        .ve-group.is-locked > .ve-group-head{background:rgba(245,158,11,.08)}
        .ve-token.is-locked{background:rgba(245,158,11,.10);box-shadow:inset 2px 0 0 #f59e0b;border-radius:7px}
        .ve-token.is-flash{outline:1px solid #f59e0b}
        .ve-token.is-autoplay{outline:1px solid #22c55e;background:rgba(34,197,94,.10);box-shadow:inset 2px 0 0 #22c55e;border-radius:7px}
        .ve-resize-handle{position:fixed;width:14px;height:14px;border-radius:4px;background:#f59e0b;border:2px solid #1f2430;box-shadow:0 0 0 1px rgba(255,255,255,.45);cursor:nwse-resize;pointer-events:auto;z-index:6;display:block}
        .ve-resize-handle[hidden]{display:none}
        .ve-token-values{display:flex;gap:4px;align-items:center;justify-content:flex-end}
        .ve-val{display:flex;align-items:center;gap:3px;min-width:0}
        .ve-val span{font-size:9px;color:#8b96a5;flex:none}
        .ve-input{width:100%;min-width:0;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.11);color:#e9edf2;border-radius:6px;padding:4px 5px;font-size:10px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
        .ve-input:focus{border-color:#4d93f8;outline:none}
        .ve-input.is-dirty{border-color:#f59e0b;background:rgba(245,158,11,.08)}
        .ve-element-card{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:9px;margin:8px}
        .ve-element-title{font-size:12px;font-weight:650;color:#e9edf2;word-break:break-all}
        .ve-element-meta{font-size:11px;color:#9aa7b7;line-height:1.65;margin-top:4px;word-break:break-all}
        .ve-k,.ve-v{display:inline-block;padding:1px 5px;border-radius:5px;background:rgba(255,255,255,.07);margin:1px 2px}
        .ve-section{margin:8px;border:1px solid rgba(255,255,255,.08);border-radius:10px;overflow:hidden}
        .ve-section-head{padding:7px 9px;background:rgba(255,255,255,.045);color:#c9d4e2;font-size:11px;font-weight:650}
        .ve-rule{padding:7px 9px;border-top:1px solid rgba(255,255,255,.06);font-size:10px}
        .ve-rule-sel{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#cfe0ff;word-break:break-all}
        .ve-rule-src{color:#748092;margin-top:2px}
        .ve-prop{display:grid;grid-template-columns:minmax(0,1fr) minmax(120px,1fr);gap:4px 8px;padding:7px 8px;border-bottom:1px solid rgba(255,255,255,.06);font-size:10px}
        .ve-prop:hover{background:rgba(255,255,255,.04)}
        .ve-prop-sel{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#cfe0ff;word-break:break-all;cursor:pointer}
        .ve-prop-src{grid-column:1/3;color:#748092;font-size:9px}
        .ve-prop-decl{display:flex;align-items:center;gap:4px;min-width:0}
        .ve-prop-name{color:#aeb8c5;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;white-space:nowrap}
        .ve-prop-input{min-width:0;flex:1;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.11);color:#e9edf2;border-radius:6px;padding:4px 5px;font-size:10px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
        .ve-prop-input:focus{border-color:#4d93f8;outline:none}
        .ve-prop-important{display:inline-flex;align-items:center;gap:2px;color:#8b96a5;font-size:9px;white-space:nowrap}
        .ve-prop-important input{accent-color:#f59e0b}
        .ve-prop.is-dirty{background:rgba(245,158,11,.08);box-shadow:inset 2px 0 0 #f59e0b}
        .ve-chips{display:flex;flex-wrap:wrap;gap:3px;margin-top:4px}
        .ve-chip{font-size:9px;padding:2px 5px;border-radius:5px;background:rgba(77,147,248,.16);color:#bcd6ff;cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .ve-chip:hover{background:rgba(77,147,248,.3)}
        .ve-change{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;align-items:center;padding:7px 8px;border-bottom:1px solid rgba(255,255,255,.06)}
        .ve-change-name{font-size:10px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#cfe0ff;word-break:break-all}
        .ve-change-val{font-size:10px;color:#9aa7b7;word-break:break-all}
        .ve-color-tools{display:flex;gap:6px;padding:8px;border-bottom:1px solid rgba(255,255,255,.08);flex-wrap:wrap}
        .ve-color-section{margin:8px;border:1px solid rgba(255,255,255,.08);border-radius:10px;overflow:hidden}
        .ve-color-section-head{padding:7px 9px;background:rgba(255,255,255,.045);color:#c9d4e2;font-size:11px;font-weight:650}
        .ve-color-grid{display:grid;grid-template-columns:1fr;gap:6px;padding:8px}
        .ve-color-card{display:flex;gap:8px;align-items:center;padding:6px;border-radius:8px;background:rgba(255,255,255,.035);cursor:pointer;min-width:0}
        .ve-color-card:hover{background:rgba(255,255,255,.08)}
        .ve-color-swatch{width:34px;height:34px;border-radius:8px;border:1px solid rgba(255,255,255,.2);flex:none;background:transparent}
        .ve-color-info{min-width:0;flex:1}
        .ve-color-name{font-size:11px;color:#dbe6f5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .ve-color-full{font-size:9px;color:#748092;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .ve-color-values{font-size:9px;color:#9aa7b7;margin-top:2px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
        .ve-color-quick{display:flex;flex-direction:column;gap:4px;align-items:center;flex:none}
        .ve-color-quick-item{display:flex;align-items:center;gap:3px;font-size:9px;color:#8b96a5;cursor:pointer}
        .ve-color-input{width:22px;height:18px;padding:0;border:1px solid rgba(255,255,255,.2);background:transparent;border-radius:4px;cursor:pointer}
        .ve-mini{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:#dbe6f5;border-radius:7px;padding:4px 6px;font-size:10px;cursor:pointer}
        .ve-mini:hover{background:rgba(255,255,255,.12)}
        .ve-mini:disabled{opacity:.35;cursor:default}
        .ve-select{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);color:#dbe6f5;border-radius:7px;padding:4px 6px;font-size:10px}
        .ve-check{display:inline-flex;align-items:center;gap:4px;color:#aeb8c5;font-size:11px;white-space:nowrap}
        .ve-check input{accent-color:#4d93f8}
        .ve-toolbar .ve-btn[data-action="toggle-active"]{font-size:16px}
      </style>
      <div class="ve-toolbar">
        <button class="ve-btn" data-action="toggle-active" title="扫描元素 (Ctrl+Shift+C)">⌖</button>
        <button class="ve-btn" data-action="toggle-outlines" title="显示所有元素范围（Pesticide 模式）">▦</button>
        <button class="ve-btn" data-action="toggle-direct-edit" title="直接编辑：拖拽右下角调宽高，滚轮调大小">⤡</button>
        <button class="ve-btn" data-action="toggle-panel" title="显示/隐藏面板">☰</button>
        <span class="ve-status" data-role="status">就绪</span>
      </div>
      <div class="ve-highlight" data-role="hover-highlight" hidden><span class="ve-label" data-role="hover-label"></span></div>
      <div class="ve-highlight is-selected" data-role="selected-highlight" hidden><span class="ve-label" data-role="selected-label"></span></div>
      <div class="ve-token-highlights" data-role="token-highlights"></div>
      <div class="ve-resize-handle" data-role="resize-handle" hidden title="拖拽调整宽高"></div>
      <aside class="ve-panel" data-role="panel" hidden>
        <header class="ve-panel-head">
          <div class="ve-title"><span class="ve-drag-handle" data-role="panel-drag" title="拖动面板">⠿</span> DSH CSS Inspector <span class="ve-version">${VERSION}</span></div>
          <div class="ve-head-actions">
            <button class="ve-mini" data-action="undo" title="撤销 (Ctrl+Z)">↶</button>
            <button class="ve-mini" data-action="redo" title="重做 (Ctrl+Shift+Z)">↷</button>
            <button class="ve-mini" data-action="refresh" title="重新扫描当前页面 CSS">刷新</button>
            <button class="ve-mini" data-action="toggle-panel" title="隐藏面板">收起</button>
          </div>
        </header>
        <div class="ve-tabs">
          <button class="ve-tab is-active" data-tab="tokens">官方 Token</button>
          <button class="ve-tab" data-tab="properties">属性</button>
          <button class="ve-tab" data-tab="element">选中元素</button>
          <button class="ve-tab" data-tab="changes">修改 (0)</button>
          <button class="ve-tab" data-tab="colors">颜色板</button>
        </div>
        <div class="ve-panel-body">
          <div class="ve-pane is-active" data-pane="tokens">
            <div class="ve-tools">
              <input class="ve-search" data-role="search" placeholder="搜索 token / 别名 / 值">
              <div class="ve-filter-tags" data-role="filter-tags">
                <button class="ve-type-filter is-active" data-type-filter="all" type="button">全部</button>
                <button class="ve-type-filter ve-scope-filter" data-token-scope="selected" type="button" disabled>选中元素 <span data-role="selected-count">0</span></button>
                <button class="ve-ref-mode is-active" data-ref-mode="all" type="button">全部引用</button>
                <button class="ve-ref-mode" data-ref-mode="effective" type="button">仅生效</button>
                <button class="ve-collection-filter" data-collection-filter="favorites" type="button">收藏 0</button>
                <button class="ve-collection-filter" data-collection-filter="history" type="button">历史 0</button>
                <button class="ve-type-filter" data-type-filter="color" type="button">颜色</button>
                <button class="ve-type-filter" data-type-filter="font" type="button">字体</button>
                <button class="ve-type-filter" data-type-filter="size" type="button">尺寸</button>
                <button class="ve-type-filter" data-type-filter="shadow" type="button">阴影</button>
                <button class="ve-type-filter" data-type-filter="gradient" type="button">渐变</button>
                <button class="ve-type-filter" data-type-filter="number" type="button">数值</button>
                <button class="ve-type-filter" data-type-filter="other" type="button">其他</button>
              </div>
              <button class="ve-mini" data-action="toggle-autoplay" title="自动播放 / 切换下一条">▶</button>
              <input class="ve-num" data-role="autoplay-interval" type="number" min="300" step="100" value="1200" title="自动播放间隔 ms">
              <button class="ve-mini" data-action="reset-order" title="恢复官方栏目和 token 顺序">重置排序</button>
              <select class="ve-select" data-role="density-preset" title="Markdown 信息密度预设">
                <option value="">密度…</option>
                <option value="compact">紧凑</option>
                <option value="tight">极密</option>
                <option value="reset">恢复默认</option>
              </select>
              <select class="ve-select" data-role="config-select" title="快速切换配置">
                <option value="">配置…</option>
              </select>
              <button class="ve-mini" data-action="save-config" title="把当前修改保存为配置">保存配置</button>
              <button class="ve-mini" data-action="set-default-config" title="把当前选中的配置设为启动默认；再次点击可取消">设为默认</button>
              <button class="ve-mini" data-action="delete-config" title="删除当前选中的配置">删除</button>
              <button class="ve-mini" data-action="export">导出 Stylus</button>
              <button class="ve-mini" data-action="export-aliases" title="导出别名、配置、顺序、收藏和历史">导出配置</button>
              <button class="ve-mini" data-action="share-code" title="复制分享码">分享码</button>
              <button class="ve-mini" data-action="import-share-code" title="粘贴分享码导入">导入码</button>
              <button class="ve-mini" data-action="import-url" title="从 URL 导入 JSON / 分享码">导入URL</button>
              <button class="ve-mini" data-action="import-aliases" title="从文件导入配置">导入文件</button>
              <button class="ve-mini" data-action="clear">清空修改</button>
              <input type="file" data-role="alias-file" accept=".json,application/json" hidden>
            </div>
            <div class="ve-list" data-role="token-list"></div>
          </div>
          <div class="ve-pane" data-pane="properties">
            <div class="ve-tools">
              <input class="ve-search" data-role="property-search" placeholder="搜索 selector / margin / padding / line-height / height">
              <button class="ve-mini" data-action="export">导出 Stylus</button>
            </div>
            <div class="ve-list" data-role="property-list"></div>
          </div>
          <div class="ve-pane" data-pane="element">
            <div class="ve-tools">
              <button class="ve-mini" data-action="show-selected-tokens">在官方 Token 中查看相关项</button>
            </div>
            <div class="ve-list" data-role="element-list">
              <div class="ve-empty">开启扫描模式后，点击页面元素查看信息。</div>
            </div>
          </div>
          <div class="ve-pane" data-pane="changes">
            <div class="ve-tools">
              <select class="ve-select" data-role="sync-dir" title="同步方向">
                <option value="light2dark">亮 → 暗</option>
                <option value="dark2light">暗 → 亮</option>
              </select>
              <button class="ve-mini" data-action="sync-all">同步全部已有</button>
              <label class="ve-check" title="开启后单边编辑会持续同步到另一边">
                <input type="checkbox" data-role="sync-live"> 持续同步
              </label>
              <button class="ve-mini" data-action="export">导出 Stylus</button>
              <button class="ve-mini" data-action="clear">清空修改</button>
            </div>
            <div class="ve-list" data-role="changes-list"></div>
          </div>
          <div class="ve-pane" data-pane="colors">
            <div class="ve-list" data-role="color-list"></div>
          </div>
        </div>
      </aside>
    `;

    document.documentElement.appendChild(host);

    return {
      host,
      root,
      toolbar: root.querySelector('.ve-toolbar'),
      panel: root.querySelector('[data-role="panel"]'),
      panelHandle: root.querySelector('[data-role="panel-drag"]'),
      status: root.querySelector('[data-role="status"]'),
      hoverHighlight: root.querySelector('[data-role="hover-highlight"]'),
      hoverLabel: root.querySelector('[data-role="hover-label"]'),
      selectedHighlight: root.querySelector('[data-role="selected-highlight"]'),
      selectedLabel: root.querySelector('[data-role="selected-label"]'),
      tokenHighlights: root.querySelector('[data-role="token-highlights"]'),
      resizeHandle: root.querySelector('[data-role="resize-handle"]'),
      selectedCount: root.querySelector('[data-role="selected-count"]'),
      search: root.querySelector('[data-role="search"]'),
      aliasFile: root.querySelector('[data-role="alias-file"]'),
      tokenList: root.querySelector('[data-role="token-list"]'),
      elementList: root.querySelector('[data-role="element-list"]'),
      propertySearch: root.querySelector('[data-role="property-search"]'),
      propertyList: root.querySelector('[data-role="property-list"]'),
      changesList: root.querySelector('[data-role="changes-list"]'),
      colorList: root.querySelector('[data-role="color-list"]'),
      tabs: Array.from(root.querySelectorAll('.ve-tab')),
      panes: Array.from(root.querySelectorAll('.ve-pane')),
    };
  }

  function bindWindowEvents() {
    window.addEventListener('mousemove', onWindowMouseMove, true);
    window.addEventListener('click', onWindowClick, true);
    window.addEventListener('keydown', onWindowKeyDown, true);
    window.addEventListener('mouseup', onGlobalMouseUp, true);
    window.addEventListener('wheel', onWindowWheel, { passive: false, capture: true });
    window.addEventListener('scroll', scheduleHighlightUpdate, true);
    window.addEventListener('resize', scheduleHighlightUpdate, true);
  }

  function bindUIEvents() {
    ui.root.addEventListener('click', onUIClick);
    ui.root.addEventListener('input', onUIInput);
    ui.root.addEventListener('change', onUIInput);
    ui.root.addEventListener('dblclick', onUIDblClick);
    ui.root.addEventListener('mouseover', onUIHover);
    ui.root.addEventListener('mouseout', onUIHover);
    ui.root.addEventListener('focusin', onUIFocusIn);
    if (ui.panelHandle) ui.panelHandle.addEventListener('mousedown', onPanelDragStart);
    if (ui.resizeHandle) ui.resizeHandle.addEventListener('mousedown', onResizeHandleMouseDown);
    ui.root.addEventListener('mousedown', onUIEditorMouseDown);
    ui.root.addEventListener('mouseup', onUIEditorMouseUp);
    ui.root.addEventListener('wheel', onUIWheel, { passive: false });
    ui.root.addEventListener('keydown', onUIKeyDown, true);
    ui.root.addEventListener('dragstart', onUIDragStart);
    ui.root.addEventListener('dragover', onUIDragover);
    ui.root.addEventListener('drop', onUIDrop);
    ui.root.addEventListener('dragend', onUIDragEnd);
  }

  function isFromUI(event) {
    try {
      return event.composedPath().some((node) => node === ui.host || (node && node.id === OVERRIDE_STYLE_ID));
    } catch (_) {
      return event.target === ui.host;
    }
  }

  function onWindowMouseMove(event) {
    if (state.panelDrag) {
      updatePanelDrag(event);
      return;
    }
    if (state.resizeDrag) {
      updateResizeDrag(event);
      return;
    }
    if (!state.active || isFromUI(event)) return;
    state.pointer.x = event.clientX;
    state.pointer.y = event.clientY;
    scheduleHighlightUpdate();
  }

  function onWindowClick(event) {
    if (!state.active || isFromUI(event)) return;
    const target = document.elementFromPoint(event.clientX, event.clientY) || event.target;
    if (!target) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    selectElement(target);
  }

  function onWindowKeyDown(event) {
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    const searchInput = path.find((node) => node && node.matches && node.matches('[data-role="search"]'));

    // If the search box is focused, Escape clears the search first instead of
    // leaving scan mode. This also fixes the case where a chip filled the
    // search box and the user wants to type a different query.
    if (searchInput && event.key === 'Escape') {
      searchInput.value = '';
      state.search = '';
      renderTokenList();
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }

    const key = event.key.toLowerCase();
    const isTextInput = path.some((node) => node && node.matches && node.matches('input, textarea, [contenteditable="true"]'));

    if ((event.ctrlKey || event.metaKey) && !isTextInput && key === 'z') {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.shiftKey) redo();
      else undo();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && !isTextInput && key === 'y') {
      event.preventDefault();
      event.stopImmediatePropagation();
      redo();
      return;
    }

    if (event.ctrlKey && event.shiftKey && key === 'c') {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleActive();
      return;
    }
    if (event.key === 'Escape') {
      if (state.active) {
        event.preventDefault();
        event.stopImmediatePropagation();
        toggleActive(false);
      } else if (state.selected) {
        selectElement(null);
      }
    }
  }

  function scheduleHighlightUpdate() {
    if (state.raf) return;
    state.raf = requestAnimationFrame(() => {
      state.raf = 0;
      updateHoverHighlight();
      updateSelectedHighlight();
      updateTokenHighlightPositions();
    });
  }

  function updateHoverHighlight() {
    if (!state.active) {
      ui.hoverHighlight.hidden = true;
      return;
    }
    const element = document.elementFromPoint(state.pointer.x, state.pointer.y);
    if (!element || element === ui.host || ui.host.contains(element)) return;
    state.hovered = element;
    positionHighlight(ui.hoverHighlight, ui.hoverLabel, element);
    ui.status.textContent = describeElement(element);
  }

  function hideSelectedHighlight() {
    if (state.selectedHighlightTimer) {
      clearTimeout(state.selectedHighlightTimer);
      state.selectedHighlightTimer = null;
    }
    state.selectedHighlightHidden = true;
    if (ui && ui.selectedHighlight) ui.selectedHighlight.hidden = true;
    if (ui && ui.resizeHandle) ui.resizeHandle.hidden = true;
  }

  function startSelectedHighlightTimer() {
    if (state.selectedHighlightTimer) clearTimeout(state.selectedHighlightTimer);
    state.selectedHighlightHidden = false;
    state.selectedHighlightUntil = Date.now() + 2200;
    state.selectedHighlightTimer = setTimeout(() => {
      state.selectedHighlightTimer = null;
      state.selectedHighlightUntil = 0;
      if (!state.directEdit) {
        state.selectedHighlightHidden = true;
        if (ui && ui.selectedHighlight) ui.selectedHighlight.hidden = true;
        if (ui && ui.resizeHandle) ui.resizeHandle.hidden = true;
      }
    }, 2200);
  }

  function updateSelectedHighlight() {
    if (!state.selected || !document.documentElement.contains(state.selected)) {
      hideSelectedHighlight();
      return;
    }
    const expired = !state.directEdit && (state.selectedHighlightHidden || (state.selectedHighlightUntil > 0 && Date.now() > state.selectedHighlightUntil));
    if (expired) {
      ui.selectedHighlight.hidden = true;
      ui.resizeHandle.hidden = true;
      return;
    }
    positionHighlight(ui.selectedHighlight, ui.selectedLabel, state.selected);
    positionResizeHandle(state.selected);
  }

  function positionHighlight(box, label, element) {
    const rect = element.getBoundingClientRect();
    box.hidden = false;
    box.style.left = `${rect.left}px`;
    box.style.top = `${rect.top}px`;
    box.style.width = `${Math.max(0, rect.width)}px`;
    box.style.height = `${Math.max(0, rect.height)}px`;
    label.textContent = `${describeElement(element)}  ${Math.round(rect.width)}×${Math.round(rect.height)}`;
  }

  function positionResizeHandle(element) {
    if (!ui || !ui.resizeHandle) return;
    if (!state.directEdit || !element || element !== state.selected || !document.documentElement.contains(element)) {
      ui.resizeHandle.hidden = true;
      return;
    }
    const rect = element.getBoundingClientRect();
    ui.resizeHandle.hidden = false;
    ui.resizeHandle.style.left = `${rect.right - 7}px`;
    ui.resizeHandle.style.top = `${rect.bottom - 7}px`;
  }

  function findElementsUsingToken(name) {
    const rules = state.tokenUsage.get(name) || [];
    const found = new Set();
    const limit = 120;

    for (const rule of rules) {
      for (const part of splitSelectorList(rule.selector)) {
        if (!part || part.includes('::')) continue;
        try {
          const nodes = document.querySelectorAll(part);
          for (const node of nodes) {
            if (node && node.nodeType === 1) found.add(node);
            if (found.size >= limit) return Array.from(found);
          }
        } catch (_) {
          // Unsupported selector for querySelectorAll: ignore.
        }
      }
    }
    return Array.from(found);
  }

  function clearTokenHighlights() {
    if (state.tokenHighlightTimer) {
      clearTimeout(state.tokenHighlightTimer);
      state.tokenHighlightTimer = null;
    }
    if (state.hoverTokenTimer) {
      clearTimeout(state.hoverTokenTimer);
      state.hoverTokenTimer = null;
    }
    for (const box of state.tokenHighlightMap.values()) {
      if (box && box.remove) box.remove();
    }
    state.tokenHighlightMap.clear();
    if (ui && ui.tokenHighlights) ui.tokenHighlights.innerHTML = '';
  }

  function updateTokenHighlightPositions() {
    if (!state.tokenHighlightMap.size) return;
    for (const [element, box] of Array.from(state.tokenHighlightMap.entries())) {
      if (!element || !element.isConnected) {
        box.remove();
        state.tokenHighlightMap.delete(element);
        continue;
      }
      const rect = element.getBoundingClientRect();
      box.style.left = `${rect.left}px`;
      box.style.top = `${rect.top}px`;
      box.style.width = `${Math.max(0, rect.width)}px`;
      box.style.height = `${Math.max(0, rect.height)}px`;
    }
  }

  function highlightTokenElements(name, options) {
    if (!name) return;
    const elements = findElementsUsingToken(name);
    highlightElementList(elements, name, options);
  }

  function highlightElementsBySelector(selector, options) {
    if (!selector) return;
    const elements = [];
    const limit = (options && options.limit) || 120;
    for (const part of splitSelectorList(selector)) {
      if (!part || part.includes('::')) continue;
      try {
        const nodes = document.querySelectorAll(part);
        for (const node of nodes) {
          if (node && node.nodeType === 1) elements.push(node);
          if (elements.length >= limit) break;
        }
      } catch (_) {
        // ignore unsupported selector
      }
      if (elements.length >= limit) break;
    }
    highlightElementList(elements, selector, options);
  }

  function highlightElementList(elements, label, options) {
    if (!ui || !ui.tokenHighlights) return;
    clearTokenHighlights();
    if (!elements.length) {
      ui.status.textContent = `${label} 当前没有匹配元素`;
      return;
    }

    const limit = Math.min(elements.length, (options && options.limit) || 120);
    for (let i = 0; i < limit; i += 1) {
      const element = elements[i];
      const box = el('div', 've-token-highlight-box');
      if (i === 0) {
        box.appendChild(el('span', 've-token-highlight-label', `${label} · ${elements.length} 个元素`));
      }
      ui.tokenHighlights.appendChild(box);
      state.tokenHighlightMap.set(element, box);
    }
    updateTokenHighlightPositions();
    ui.status.textContent = `${label} → ${elements.length} 个元素`;

    const duration = options && typeof options.duration === 'number' ? options.duration : 1800;
    if (duration > 0) {
      state.tokenHighlightTimer = setTimeout(() => clearTokenHighlights(), duration);
    }
  }

  function describeElement(element) {
    if (!element || !element.tagName) return '';
    const tag = element.tagName.toLowerCase();
    const id = element.id ? `#${element.id}` : '';
    const classes = element.classList ? Array.from(element.classList).slice(0, 2).map((c) => `.${c}`).join('') : '';
    const sem = element.getAttribute('data-dsh-surface')
      || element.getAttribute('data-dsh-part')
      || element.getAttribute('data-slot')
      || element.getAttribute('role')
      || '';
    return `${tag}${id}${classes}${sem ? ` [${sem}]` : ''}`;
  }

  function selectElement(element) {
    clearTokenHighlights();
    if (!element || !document.documentElement.contains(element)) {
      state.selected = null;
      state.selectedTokenNode = null;
      state.selectedTokenRelation = 'self';
      state.selectedTokensAll = new Set();
      state.selectedTokensEffective = new Set();
      state.selectedTokens = new Set();
      state.selectedFilter = false;
      hideSelectedHighlight();
      updateRefModeButtons();
      updateSelectedScope();
      renderElementPane();
      renderTokenList();
      return;
    }

    const tokenInfo = getTokenInfoForElement(element);
    state.selected = element;
    state.selectedTokenNode = tokenInfo.node;
    state.selectedTokenRelation = tokenInfo.relation;
    state.selectedTokensAll = new Set(tokenInfo.all);
    state.selectedTokensEffective = collectEffectiveTokensForNode(tokenInfo.node);
    state.selectedTokens = new Set(activeSelectedTokens());
    state.selectedFilter = state.selectedTokens.size > 0;
    state.typeFilter = 'all';
    state.collectionFilter = 'all';
    state.search = '';
    if (ui && ui.search) ui.search.value = '';
    updateFilterTags();
    updateRefModeButtons();
    updateCollectionChips();

    startSelectedHighlightTimer();
    updateSelectedHighlight();
    updateSelectedScope();
    setTab('tokens');
    renderElementPane();
    renderTokenList();
    focusLockedToken();

    if (state.selectedTokens.size) {
      const modeLabel = state.refMode === 'effective' ? '仅生效' : '全部引用';
      const relationLabel = state.selectedTokenRelation === 'self' ? '' : ' · 祖先回退';
      ui.status.textContent = `已锁定 ${state.selectedTokens.size} 个官方 token（${modeLabel}${relationLabel}）`;
    } else {
      ui.status.textContent = '当前元素未匹配到官方 token';
    }
  }

  function getTokenInfoForElement(element) {
    if (!element) return { node: null, relation: 'self', all: new Set() };

    const direct = collectTokensForNode(element);
    if (direct.size) return { node: element, relation: 'self', all: direct };

    // Many DSH surfaces inherit color/background tokens from a parent or
    // container instead of referencing them in their own rule. If the exact
    // node has no direct var() usage, walk a few ancestors so the lock panel
    // still opens on something meaningful instead of an empty list.
    let node = element.parentElement;
    let depth = 0;
    while (node && node !== document.body && depth < 6) {
      const inherited = collectTokensForNode(node);
      if (inherited.size) {
        return { node, relation: depth === 0 ? 'parent' : 'ancestor', all: inherited };
      }
      node = node.parentElement;
      depth += 1;
    }
    return { node: element, relation: 'self', all: direct };
  }

  function collectTokensForNode(node) {
    const names = new Set();
    if (!node) return names;
    const matched = getMatchedRules(node);
    for (const rule of matched) collectUsedTokens(rule.style, names);
    collectUsedTokens(node.style, names);
    return names;
  }

  function activeSelectedTokens() {
    return state.refMode === 'effective' ? state.selectedTokensEffective : state.selectedTokensAll;
  }

  function parseCssDeclarations(cssText) {
    const declarations = [];
    if (!cssText) return declarations;
    const chunks = [];
    let current = '';
    let depth = 0;
    let quote = null;

    const pushChunk = () => {
      const chunk = current.trim();
      if (chunk) chunks.push(chunk);
      current = '';
    };

    for (let i = 0; i < cssText.length; i += 1) {
      const ch = cssText[i];
      if (quote) {
        current += ch;
        if (ch === quote && cssText[i - 1] !== '\\') quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        current += ch;
        continue;
      }
      if (ch === '(' || ch === '[') depth += 1;
      if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
      if (ch === ';' && depth === 0) {
        pushChunk();
        continue;
      }
      current += ch;
    }
    pushChunk();

    for (const chunk of chunks) {
      let colon = -1;
      let colonDepth = 0;
      let colonQuote = null;
      for (let i = 0; i < chunk.length; i += 1) {
        const ch = chunk[i];
        if (colonQuote) {
          if (ch === colonQuote && chunk[i - 1] !== '\\') colonQuote = null;
          continue;
        }
        if (ch === '"' || ch === "'") {
          colonQuote = ch;
          continue;
        }
        if (ch === '(' || ch === '[') colonDepth += 1;
        if (ch === ')' || ch === ']') colonDepth = Math.max(0, colonDepth - 1);
        if (ch === ':' && colonDepth === 0) {
          colon = i;
          break;
        }
      }
      if (colon < 0) continue;
      const property = chunk.slice(0, colon).trim();
      let value = chunk.slice(colon + 1).trim();
      if (!property || !value) continue;
      const important = /\s*!important\s*$/i.test(value);
      value = value.replace(/\s*!important\s*$/i, '').trim();
      declarations.push({ property, value, important });
    }
    return declarations;
  }

  function selectorSpecificity(selector) {
    const clean = String(selector || '').replace(/\([^)]*\)/g, '()');
    const ids = (clean.match(/#[\w-]+/g) || []).length;
    const classes = (clean.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+(?:\([^)]*\))?/g) || []).length;
    const types = (clean.match(/(^|[\s>+~])([a-zA-Z][\w-]*)|::[\w-]+/g) || []).length;
    return ids * 10000 + classes * 100 + types;
  }

  function bestMatchingSelectorSpecificity(selectorText, node) {
    let best = -1;
    for (const part of splitSelectorList(selectorText)) {
      try {
        if (node.matches(part)) best = Math.max(best, selectorSpecificity(part));
      } catch (_) {
        // ignore unsupported selector
      }
    }
    return best;
  }

  function isBetterDeclaration(candidate, current) {
    if (!current) return true;
    if (candidate.important !== current.important) return candidate.important;
    if (candidate.origin !== current.origin) return candidate.origin > current.origin;
    if (candidate.specificity !== current.specificity) return candidate.specificity > current.specificity;
    return candidate.order > current.order;
  }

  function collectEffectiveTokensForNode(node) {
    const tokens = new Set();
    if (!node) return tokens;
    const winners = new Map();

    const considerDeclarations = (declarations, meta) => {
      for (const declaration of declarations) {
        if (!declaration || !declaration.property) continue;
        const candidate = {
          property: declaration.property,
          value: declaration.value,
          important: declaration.important,
          origin: meta.origin,
          specificity: meta.specificity,
          order: meta.order,
        };
        if (isBetterDeclaration(candidate, winners.get(candidate.property))) {
          winners.set(candidate.property, candidate);
        }
      }
    };

    for (const rule of getMatchedRules(node)) {
      const specificity = bestMatchingSelectorSpecificity(rule.selector, node);
      if (specificity < 0) continue;
      let declarations = parseCssDeclarations(rule.style && rule.style.cssText ? rule.style.cssText : '');
      if (!declarations.length && rule.style) {
        for (let i = 0; i < rule.style.length; i += 1) {
          const property = rule.style[i];
          const value = rule.style.getPropertyValue(property);
          if (!property || !value) continue;
          declarations.push({
            property,
            value,
            important: rule.style.getPropertyPriority(property) === 'important',
          });
        }
      }
      considerDeclarations(declarations, {
        origin: 0,
        specificity,
        order: rule.order,
      });
    }

    // Inline styles are author origin level 1 for our approximation.
    const inlineDeclarations = parseCssDeclarations(node.style && node.style.cssText ? node.style.cssText : '');
    considerDeclarations(inlineDeclarations, {
      origin: 1,
      specificity: 1000000,
      order: Number.MAX_SAFE_INTEGER,
    });

    for (const winner of winners.values()) {
      if (winner.value && winner.value.includes('var(')) {
        collectTokensFromValue(winner.value, tokens);
      }
    }
    return tokens;
  }

  function collectTokensFromValue(value, out) {
    const re = /var\(\s*(--[\w-]+)/g;
    let match;
    while ((match = re.exec(value))) out.add(match[1]);
  }

  function updateSelectedScope() {
    if (!ui) return;
    const chip = ui.root.querySelector('[data-token-scope="selected"]');
    if (ui.selectedCount) ui.selectedCount.textContent = String(state.selectedTokens.size);
    if (!chip) return;
    chip.disabled = state.selectedTokens.size === 0;
    chip.classList.toggle('is-active', state.selectedFilter);
  }

  function toggleActive(force) {
    state.active = typeof force === 'boolean' ? force : !state.active;
    const button = ui.root.querySelector('[data-action="toggle-active"]');
    button.classList.toggle('is-on', state.active);
    ui.hoverHighlight.hidden = !state.active;
    ui.status.textContent = state.active ? '扫描中：移动指针高亮，点击锁定' : '就绪';
    if (!state.active) {
      state.hovered = null;
      ui.hoverHighlight.hidden = true;
      hideSelectedHighlight();
    }
  }

  function setPanelOpen(open) {
    state.panelOpen = typeof open === 'boolean' ? open : !state.panelOpen;
    ui.panel.hidden = !state.panelOpen;
  }

  function setTab(tab) {
    state.tab = tab;
    for (const node of ui.tabs) node.classList.toggle('is-active', node.dataset.tab === tab);
    for (const pane of ui.panes) pane.classList.toggle('is-active', pane.dataset.pane === tab);
    if (tab === 'changes') renderChanges();
    if (tab === 'colors') renderColorBoard();
    if (tab === 'properties') renderPropertyPane();
  }

  // ---------------------------------------------------------------------------
  // UI event delegation
  // ---------------------------------------------------------------------------

  function onUIClick(event) {
    const favNode = event.target.closest && event.target.closest('[data-fav-token]');
    if (favNode) {
      toggleFavorite(favNode.dataset.favToken);
      return;
    }

    const colorCard = event.target.closest && event.target.closest('[data-color-token]');
    if (colorCard) {
      if (event.target.closest && event.target.closest('input[data-color-input]')) return;
      revealToken(colorCard.dataset.colorToken);
      return;
    }

    const collectionNode = event.target.closest && event.target.closest('[data-collection-filter]');
    if (collectionNode) {
      const mode = collectionNode.dataset.collectionFilter;
      state.collectionFilter = state.collectionFilter === mode ? 'all' : mode;
      state.selectedFilter = false;
      state.typeFilter = 'all';
      state.search = '';
      if (ui.search) ui.search.value = '';
      updateFilterTags();
      updateSelectedScope();
      updateCollectionChips();
      renderTokenList();
      ui.status.textContent = state.collectionFilter === 'favorites'
        ? `只看收藏：${state.favorites.size} 项`
        : state.collectionFilter === 'history'
          ? `只看历史：${state.history.length} 项`
          : '显示全部 token';
      return;
    }

    const refNode = event.target.closest && event.target.closest('[data-ref-mode]');
    if (refNode) {
      state.refMode = refNode.dataset.refMode === 'effective' ? 'effective' : 'all';
      state.selectedTokens = new Set(activeSelectedTokens());
      state.selectedFilter = state.selectedTokens.size > 0;
      updateRefModeButtons();
      updateSelectedScope();
      renderTokenList();
      if (state.selectedFilter) focusLockedToken();
      const modeLabel = state.refMode === 'effective' ? '仅生效' : '全部引用';
      ui.status.textContent = state.selected
        ? `已切换到${modeLabel}（${state.selectedTokens.size} 项）`
        : `已切换到${modeLabel}`;
      return;
    }

    const scopeNode = event.target.closest && event.target.closest('[data-token-scope]');
    if (scopeNode) {
      if (scopeNode.disabled) return;
      state.selectedFilter = !state.selectedFilter;
      updateSelectedScope();
      renderTokenList();
      if (state.selectedFilter) focusLockedToken();
      return;
    }

    const typeNode = event.target.closest && event.target.closest('[data-type-filter]');
    if (typeNode) {
      state.typeFilter = typeNode.dataset.typeFilter || 'all';
      updateFilterTags();
      renderTokenList();
      return;
    }

    const actionNode = event.target.closest && event.target.closest('[data-action]');
    if (actionNode) {
      const action = actionNode.dataset.action;
      if (action === 'toggle-active') toggleActive();
      if (action === 'toggle-panel') setPanelOpen();
      if (action === 'refresh') {
        buildCatalog();
        renderAll();
      }
      if (action === 'undo') undo();
      if (action === 'redo') redo();
      if (action === 'toggle-outlines') toggleOutlineAll();
      if (action === 'toggle-direct-edit') toggleDirectEdit();
      if (action === 'toggle-autoplay') toggleAutoplay();
      if (action === 'reset-order') resetCustomOrder();
      if (action === 'save-config') saveCurrentConfig();
      if (action === 'set-default-config') setDefaultConfig();
      if (action === 'delete-config') deleteCurrentConfig();
      if (action === 'unlock-selected') {
        state.selectedFilter = false;
        updateSelectedScope();
        renderTokenList();
        ui.status.textContent = '已解除选中元素锁定';
      }
      if (action === 'show-selected-tokens') {
        if (state.selectedTokens.size) {
          state.selectedFilter = true;
          state.typeFilter = 'all';
          updateFilterTags();
          updateSelectedScope();
          setTab('tokens');
          renderTokenList();
          focusLockedToken();
        }
      }
      if (action === 'export') exportStylus();
      if (action === 'export-aliases') exportAliases();
      if (action === 'share-code') exportShareCode();
      if (action === 'import-share-code') importShareCode();
      if (action === 'import-url') importFromUrl();
      if (action === 'import-aliases') ui.aliasFile.click();
      if (action === 'sync-all') syncAllOverrides();
      if (action === 'clear') clearOverrides();
      if (action === 'reset-token') {
        const name = actionNode.dataset.token;
        if (name) resetToken(name);
      }
      if (action === 'reset-direct-edit') {
        const id = actionNode.dataset.directId;
        if (id) resetDirectEditById(id);
      }
      if (action === 'clear-direct-edits') resetAllDirectEdits();
      if (action === 'reset-prop') {
        const key = actionNode.dataset.propKey;
        if (key) resetComponentOverride(key);
      }
    }

    const tabNode = event.target.closest && event.target.closest('[data-tab]');
    if (tabNode) setTab(tabNode.dataset.tab);

    const groupHead = event.target.closest && event.target.closest('.ve-group-head');
    if (groupHead) {
      // Locked selected-token mode keeps matching groups open until the
      // "选中元素" filter is explicitly turned off.
      if (!state.selectedFilter) {
        const group = groupHead.closest('.ve-group');
        if (group) {
          if (group.classList.contains('is-collapsed')) focusGroup(group);
          else group.classList.add('is-collapsed');
        }
      }
    }

    const propSelector = event.target.closest && event.target.closest('[data-prop-selector]');
    if (propSelector) {
      highlightElementsBySelector(propSelector.dataset.propSelector, { duration: 2200 });
    }

    const chip = event.target.closest && event.target.closest('[data-token-chip]');
    if (chip) revealToken(chip.dataset.tokenChip);

    const tokenRow = event.target.closest && event.target.closest('.ve-token[data-token]');
    if (tokenRow && tokenRow.dataset.token) {
      recordHistory(tokenRow.dataset.token);
      highlightTokenElements(tokenRow.dataset.token, { duration: 2200 });
    }
  }

  function onUIInput(event) {
    const input = event.target;
    if (!input || !input.matches) return;

    // Official token search box.
    if (input.matches('[data-role="search"]')) {
      state.search = input.value;
      renderTokenList();
      return;
    }

    if (input.matches('[data-role="property-search"]')) {
      state.propertySearch = input.value;
      renderPropertyPane();
      return;
    }

    if (input.matches('[data-role="density-preset"]')) {
      const preset = input.value;
      if (preset === 'reset') clearDensityPreset();
      else if (preset) applyDensityPreset(preset);
      input.value = '';
      return;
    }

    if (input.matches('[data-role="config-select"]')) {
      const id = input.value;
      if (id) applyConfigById(id);
      return;
    }

    if (input.matches('[data-role="sync-dir"]')) {
      state.syncDir = input.value;
      ui.status.textContent = state.syncDir === 'light2dark' ? '持续同步方向：亮 → 暗' : '持续同步方向：暗 → 亮';
      return;
    }

    if (input.matches('[data-role="sync-live"]')) {
      state.syncLive = Boolean(input.checked);
      ui.status.textContent = state.syncLive ? '持续同步已开启' : '持续同步已关闭';
      return;
    }

    if (input.matches('[data-role="alias-file"]')) {
      onAliasFileChange(input);
      return;
    }

    if (input.matches('input[data-color-input]')) {
      const tokenName = input.dataset.colorToken;
      const mode = input.dataset.colorMode;
      setOverride(tokenName, mode, input.value);
      if (event.type === 'change' && state.tab === 'colors') renderColorBoard();
      return;
    }

    if (input.matches('[data-prop-input]')) {
      const row = input.closest('.ve-prop');
      const important = row ? row.querySelector('[data-prop-important]') : null;
      setComponentOverride(input.dataset.selector, input.dataset.property, input.value, important ? important.checked : false);
      return;
    }

    if (input.matches('[data-prop-important]')) {
      const row = input.closest('.ve-prop');
      const propInput = row ? row.querySelector('[data-prop-input]') : null;
      if (propInput) {
        setComponentOverride(propInput.dataset.selector, propInput.dataset.property, propInput.value, input.checked);
      }
      return;
    }

    if (!input.matches('.ve-input[data-token][data-mode]')) return;
    const tokenName = input.dataset.token;
    const mode = input.dataset.mode;
    setOverride(tokenName, mode, input.value);
    input.classList.toggle('is-dirty', isOverrideDirty(tokenName, mode));

    // Live preview uses input events; history commits on change / blur so a
    // whole typing session is one undo step.
    if (event.type === 'change') commitEditBaseline();
  }

  function onUIDblClick(event) {
    if (event.target.closest && event.target.closest('[data-fav-token]')) return;

    const groupTitle = event.target.closest && event.target.closest('.ve-group-title');
    if (groupTitle) {
      const section = groupTitle.closest('.ve-group');
      if (section && section.dataset.group) {
        editGroupAlias(section.dataset.group);
        return;
      }
    }

    const nameNode = event.target.closest && event.target.closest('.ve-token-name[data-token]');
    if (!nameNode) return;
    const name = nameNode.dataset.token;
    const current = friendlyName(name);
    const next = prompt(`自定义简称 / 翻译（${name}）`, current);
    if (next == null) return;
    const trimmed = next.trim();
    if (!trimmed) {
      delete state.aliases[name];
    } else {
      state.aliases[name] = Object.assign({}, state.aliases[name], { short: trimmed });
    }
    saveJSON(ALIAS_STORAGE_KEY, state.aliases);
    renderTokenList();
  }

  function focusGroup(group) {
    if (!group || state.selectedFilter) return;
    const sections = ui.tokenList.querySelectorAll('.ve-group');
    for (const section of sections) {
      section.classList.toggle('is-collapsed', section !== group);
    }
  }

  function onUIHover(event) {
    const tokenRow = event.target.closest && event.target.closest('.ve-token');
    if (tokenRow) {
      const token = tokenRow.dataset.token;
      if (event.type === 'mouseover' && !tokenRow.contains(event.relatedTarget)) {
        clearTimeout(state.hoverTokenTimer);
        state.hoverTokenTimer = setTimeout(() => {
          highlightTokenElements(token, { duration: 0 });
        }, 140);
      }
      if (event.type === 'mouseout' && !tokenRow.contains(event.relatedTarget)) {
        clearTimeout(state.hoverTokenTimer);
        clearTokenHighlights();
      }
    }

    const group = event.target.closest && event.target.closest('.ve-group');
    if (!group) return;
    const head = group.querySelector(':scope > .ve-group-head');
    if (!head) return;
    if (event.type === 'mouseover' && event.target === head) {
      const timer = state.hoverTimers.get(group);
      if (timer) clearTimeout(timer);
      state.hoverTimers.set(group, setTimeout(() => {
        focusGroup(group);
      }, 200));
    }
    if (event.type === 'mouseout' && event.target === head) {
      if (state.selectedFilter) return;
      const timer = setTimeout(() => {
        if (!group.matches(':hover')) group.classList.add('is-collapsed');
      }, 500);
      state.hoverTimers.set(group, timer);
    }
  }

  function toggleOutlineAll(force) {
    state.outlineAll = typeof force === 'boolean' ? force : !state.outlineAll;
    const button = ui.root.querySelector('[data-action="toggle-outlines"]');
    if (button) button.classList.toggle('is-on', state.outlineAll);

    let style = document.getElementById(OUTLINE_STYLE_ID);
    if (!style && state.outlineAll) {
      style = document.createElement('style');
      style.id = OUTLINE_STYLE_ID;
      style.dataset.dshVe = '1';
      document.head.appendChild(style);
    }
    if (style) {
      style.textContent = state.outlineAll
        ? `body *:not(#${HOST_ID}) { outline: 1px solid rgba(34,197,94,.65) !important; outline-offset: -1px; }`
        : '';
      if (!state.outlineAll) style.remove();
    }
    ui.status.textContent = state.outlineAll ? '已显示所有元素范围' : '已关闭所有元素范围';
  }

  function toggleDirectEdit(force) {
    state.directEdit = typeof force === 'boolean' ? force : !state.directEdit;
    const button = ui.root.querySelector('[data-action="toggle-direct-edit"]');
    if (button) button.classList.toggle('is-on', state.directEdit);

    if (state.directEdit) {
      state.selectedHighlightHidden = false;
      state.selectedHighlightUntil = 0;
      if (state.selectedHighlightTimer) {
        clearTimeout(state.selectedHighlightTimer);
        state.selectedHighlightTimer = null;
      }
    } else if (state.selected) {
      startSelectedHighlightTimer();
    } else if (ui.resizeHandle) {
      ui.resizeHandle.hidden = true;
    }

    updateSelectedHighlight();
    ui.status.textContent = state.directEdit
      ? (state.selected ? '直接编辑：拖拽右下角调宽高，滚轮调大小' : '直接编辑已开启，请先点击选择一个元素')
      : '直接编辑已关闭';
  }

  function onResizeHandleMouseDown(event) {
    if (!state.selected || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = state.selected.getBoundingClientRect();
    state.resizeDrag = {
      element: state.selected,
      startX: event.clientX,
      startY: event.clientY,
      startWidth: rect.width,
      startHeight: rect.height,
      originalInlineWidth: state.selected.style.getPropertyValue('width'),
      originalInlineHeight: state.selected.style.getPropertyValue('height'),
    };
    ui.status.textContent = '拖拽中：调整宽高';
  }

  function updateResizeDrag(event) {
    const drag = state.resizeDrag;
    if (!drag || !drag.element) return;
    event.preventDefault();
    const width = Math.max(8, drag.startWidth + (event.clientX - drag.startX));
    const height = Math.max(8, drag.startHeight + (event.clientY - drag.startY));
    recordDirectEdit(drag.element, {
      inlineWidth: drag.originalInlineWidth,
      inlineHeight: drag.originalInlineHeight,
    });
    drag.element.style.width = `${Math.round(width)}px`;
    drag.element.style.height = `${Math.round(height)}px`;
    recordDirectEdit(drag.element);
    scheduleHighlightUpdate();
  }

  function finishResizeDrag() {
    if (!state.resizeDrag) return;
    state.resizeDrag = null;
    ui.status.textContent = '已调整宽高';
    scheduleHighlightUpdate();
  }

  function onWindowWheel(event) {
    if (!state.directEdit || !state.selected || isFromUI(event)) return;
    const element = document.elementFromPoint(event.clientX, event.clientY);
    if (!element || (element !== state.selected && !state.selected.contains(element))) return;

    event.preventDefault();
    event.stopPropagation();
    const rect = state.selected.getBoundingClientRect();
    recordDirectEdit(state.selected, {
      inlineWidth: state.selected.style.getPropertyValue('width'),
      inlineHeight: state.selected.style.getPropertyValue('height'),
    });
    const delta = event.deltaY > 0 ? -4 : 4;
    const nearRight = event.clientX - rect.left > rect.width * 0.66;
    const nearBottom = event.clientY - rect.top > rect.height * 0.66;
    let width = rect.width;
    let height = rect.height;

    if (event.shiftKey || (nearBottom && !nearRight)) {
      height += delta;
    } else if (event.altKey || (nearRight && !nearBottom)) {
      width += delta;
    } else {
      width += delta;
      height += delta;
    }

    state.selected.style.width = `${Math.max(8, Math.round(width))}px`;
    state.selected.style.height = `${Math.max(8, Math.round(height))}px`;
    recordDirectEdit(state.selected);
    ui.status.textContent = `直接编辑：${Math.round(width)} × ${Math.round(height)}`;
    scheduleHighlightUpdate();
  }

  // ---------------------------------------------------------------------------
  // History, sync, aliases, quick adjustment
  // ---------------------------------------------------------------------------

  function snapshotDirectEdits() {
    return Array.from(state.directEdits.values()).map((edit) => ({
      id: edit.id,
      element: edit.element,
      selector: edit.selector,
      width: edit.width,
      height: edit.height,
      originalInlineWidth: edit.originalInlineWidth,
      originalInlineHeight: edit.originalInlineHeight,
      originalRectWidth: edit.originalRectWidth,
      originalRectHeight: edit.originalRectHeight,
    }));
  }

  function snapshotOverrides() {
    return {
      overrides: Array.from(state.overrides.values()).map((item) => ({ ...item })),
      directEdits: snapshotDirectEdits(),
    };
  }

  function serializeOverrides(snapshot) {
    const overrideList = snapshot && Array.isArray(snapshot.overrides)
      ? snapshot.overrides
      : Array.isArray(snapshot) ? snapshot : [];
    const directList = snapshot && Array.isArray(snapshot.directEdits) ? snapshot.directEdits : [];
    return JSON.stringify({
      overrides: overrideList.slice().sort((a, b) => a.name.localeCompare(b.name)),
      directEdits: directList.slice().sort((a, b) => String(a.id).localeCompare(String(b.id)))
        .map((edit) => ({ id: edit.id, width: edit.width, height: edit.height, selector: edit.selector })),
    });
  }

  function restoreDirectEdits(entries) {
    const nextEntries = Array.isArray(entries) ? entries : [];
    const nextElements = new Set(nextEntries.map((entry) => entry.element));

    for (const [element, edit] of Array.from(state.directEdits.entries())) {
      if (nextElements.has(element)) continue;
      if (!element) continue;
      if (edit.originalInlineWidth) element.style.width = edit.originalInlineWidth;
      else element.style.removeProperty('width');
      if (edit.originalInlineHeight) element.style.height = edit.originalInlineHeight;
      else element.style.removeProperty('height');
    }

    const nextMap = new Map();
    for (const entry of nextEntries) {
      if (!entry || !entry.element || !entry.element.isConnected) continue;
      if (entry.width) entry.element.style.width = entry.width;
      else entry.element.style.removeProperty('width');
      if (entry.height) entry.element.style.height = entry.height;
      else entry.element.style.removeProperty('height');
      nextMap.set(entry.element, { ...entry });
    }
    state.directEdits = nextMap;
  }

  function restoreOverrides(snapshot) {
    const overrideList = snapshot && Array.isArray(snapshot.overrides)
      ? snapshot.overrides
      : Array.isArray(snapshot) ? snapshot : [];
    state.overrides = new Map(overrideList.map((item) => [item.name, { ...item }]));
    restoreDirectEdits(snapshot && Array.isArray(snapshot.directEdits) ? snapshot.directEdits : []);
    applyOverrides();
    renderTokenList();
    renderChanges();
    renderElementPane();
    scheduleHighlightUpdate();
    updateUndoButtons();
  }

  function pushUndoSnapshot(snapshot) {
    state.undoStack.push(snapshot || snapshotOverrides());
    if (state.undoStack.length > state.maxUndo) state.undoStack.shift();
    state.redoStack = [];
    updateUndoButtons();
  }

  function commitEditBaseline() {
    if (!state.editBaseline) return;
    const before = serializeOverrides(state.editBaseline);
    const after = serializeOverrides(snapshotOverrides());
    if (before !== after) pushUndoSnapshot(state.editBaseline);
    state.editBaseline = null;
  }

  function undo() {
    if (!state.undoStack.length) return;
    const current = snapshotOverrides();
    const previous = state.undoStack.pop();
    state.redoStack.push(current);
    restoreOverrides(previous);
  }

  function redo() {
    if (!state.redoStack.length) return;
    const current = snapshotOverrides();
    const next = state.redoStack.pop();
    state.undoStack.push(current);
    restoreOverrides(next);
  }

  function updateUndoButtons() {
    if (!ui) return;
    const undoButton = ui.root.querySelector('[data-action="undo"]');
    const redoButton = ui.root.querySelector('[data-action="redo"]');
    if (undoButton) undoButton.disabled = state.undoStack.length === 0;
    if (redoButton) redoButton.disabled = state.redoStack.length === 0;
  }

  function onUIFocusIn(event) {
    const input = event.target;
    if (!input || !input.matches) return;
    if (input.matches('.ve-input[data-token][data-mode]')) {
      recordHistory(input.dataset.token);
      state.editBaseline = snapshotOverrides();
    }
  }

  function onUIEditorMouseDown(event) {
    if (event.button === 0) state.uiLeftDown = true;
  }

  function onUIEditorMouseUp(event) {
    if (event.button === 0) state.uiLeftDown = false;
  }

  function applyPanelPosition() {
    const position = state.panelPosition;
    if (!position || typeof position !== 'object') return;
    if (typeof position.left === 'number') ui.panel.style.left = `${position.left}px`;
    if (typeof position.top === 'number') ui.panel.style.top = `${position.top}px`;
    if (typeof position.width === 'number') ui.panel.style.width = `${position.width}px`;
    if (typeof position.height === 'number') ui.panel.style.height = `${position.height}px`;
    ui.panel.style.right = 'auto';
    ui.panel.style.bottom = 'auto';
  }

  function onPanelDragStart(event) {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = ui.panel.getBoundingClientRect();
    ui.panel.style.left = `${rect.left}px`;
    ui.panel.style.top = `${rect.top}px`;
    ui.panel.style.right = 'auto';
    ui.panel.style.bottom = 'auto';
    ui.panel.style.width = `${rect.width}px`;
    ui.panel.style.height = `${rect.height}px`;
    state.panelDrag = {
      startX: event.clientX,
      startY: event.clientY,
      startLeft: rect.left,
      startTop: rect.top,
      width: rect.width,
      height: rect.height,
    };
    ui.panel.classList.add('is-dragging');
  }

  function updatePanelDrag(event) {
    const drag = state.panelDrag;
    if (!drag) return;
    event.preventDefault();
    const maxLeft = Math.max(0, window.innerWidth - drag.width);
    const maxTop = Math.max(0, window.innerHeight - drag.height);
    const left = Math.min(Math.max(0, drag.startLeft + event.clientX - drag.startX), maxLeft);
    const top = Math.min(Math.max(0, drag.startTop + event.clientY - drag.startY), maxTop);
    ui.panel.style.left = `${Math.round(left)}px`;
    ui.panel.style.top = `${Math.round(top)}px`;
  }

  function finishPanelDrag() {
    if (!state.panelDrag) return;
    const rect = ui.panel.getBoundingClientRect();
    state.panelPosition = {
      left: Math.round(rect.left),
      top: Math.round(rect.top),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    };
    saveJSON(PANEL_POS_STORAGE_KEY, state.panelPosition);
    state.panelDrag = null;
    ui.panel.classList.remove('is-dragging');
    ui.status.textContent = '面板位置已保存';
  }

  function onGlobalMouseUp() {
    state.uiLeftDown = false;
    if (state.panelDrag) finishPanelDrag();
    if (state.resizeDrag) finishResizeDrag();
  }

  function findTokenInput(target) {
    if (!target || !target.closest) return null;
    const direct = target.closest('.ve-input[data-token][data-mode]');
    if (direct) return direct;
    const row = target.closest('.ve-token');
    return row ? row.querySelector('.ve-input[data-token][data-mode]') : null;
  }

  function adjustInputBy(input, direction, sourceEvent) {
    if (!input) return false;
    if (!state.editBaseline) state.editBaseline = snapshotOverrides();
    const raw = String(input.value || '').trim();
    const match = raw.match(/^(-?\d+(?:\.\d+)?)(.*)$/);
    if (!match) return false;
    const number = Number(match[1]);
    if (!Number.isFinite(number)) return false;
    const unit = match[2] || '';
    const event = sourceEvent || {};
    let step = 1;
    if (event.shiftKey) step = 10;
    else if (event.altKey) step = 0.1;
    const decimals = (match[1].split('.')[1] || '').length;
    const places = step < 1 ? Math.max(decimals, 1) : decimals;
    const next = number + direction * step;
    input.value = next.toFixed(places).replace(/\.0+$/, '') + unit;
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    input.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    return true;
  }

  function moveTokenInputFocus(input, direction) {
    if (!input) return false;
    const inputs = Array.from(ui.tokenList.querySelectorAll('.ve-input[data-token][data-mode]'))
      .filter((node) => node.getClientRects().length > 0);
    const index = inputs.indexOf(input);
    if (index < 0) return false;
    const next = inputs[index + direction];
    if (!next) return false;
    next.focus();
    if (typeof next.select === 'function') next.select();
    return true;
  }

  function onUIWheel(event) {
    if (!(event.altKey || state.uiLeftDown)) return;
    const input = findTokenInput(event.target);
    if (!input) return;
    event.preventDefault();
    adjustInputBy(input, event.deltaY > 0 ? -1 : 1, event);
  }

  function onUIKeyDown(event) {
    const input = findTokenInput(event.target);
    if (!input) return;

    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      moveTokenInputFocus(input, event.key === 'ArrowDown' ? 1 : -1);
      return;
    }

    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      adjustInputBy(input, event.key === 'ArrowRight' ? 1 : -1, event);
    }
  }

  function syncAllOverrides(skipConfirm) {
    const direction = state.syncDir;
    const sourceMode = direction === 'light2dark' ? 'light' : 'dark';
    const targetMode = direction === 'light2dark' ? 'dark' : 'light';
    const candidates = Array.from(state.tokenMap.values())
      .filter((token) => pickTokenDef(token, 'light') && pickTokenDef(token, 'dark'));

    const actionable = candidates.filter((token) => {
      const source = currentTokenValue(token, sourceMode);
      const target = currentTokenValue(token, targetMode);
      return source !== '' && source !== target;
    });

    if (!actionable.length) {
      ui.status.textContent = '没有需要同步的 token';
      return;
    }
    const sourceLabel = sourceMode === 'light' ? '浅色' : '暗色';
    if (!skipConfirm && !confirm(`把 ${actionable.length} 个 token 的${sourceLabel}值同步到另一边？`)) return;

    pushUndoSnapshot();
    for (const token of actionable) {
      writeOverride(token.name, targetMode, currentTokenValue(token, sourceMode), { liveSync: false });
    }
    applyOverrides();
    renderTokenList();
    renderChanges();
    renderElementPane();
    updateUndoButtons();
    ui.status.textContent = `已同步 ${actionable.length} 个 token`;
  }

  function buildExportData() {
    return {
      schemaVersion: 1,
      kind: 'dsh-css-inspector-aliases',
      exportedAt: new Date().toISOString(),
      overrides: snapshotOverrides().overrides,
      componentOverrides: Array.from(state.componentOverrides.values()),
      aliases: state.aliases,
      groups: state.groupAliases,
      groupOrder: state.groupOrder,
      tokenOrder: state.tokenOrder,
      favorites: Array.from(state.favorites),
      history: state.history,
      configs: state.configs,
      defaultConfigId: state.defaultConfigId || '',
    };
  }

  function encodeShareCode(data) {
    const json = JSON.stringify(data);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/=+$/, '');
  }

  function decodeShareCode(code) {
    let text = String(code || '').trim().replace(/\s+/g, '');
    if (!text) throw new Error('分享码为空');
    const padding = text.length % 4;
    if (padding) text += '='.repeat(4 - padding);
    const binary = atob(text);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function exportAliases() {
    const data = buildExportData();
    const text = JSON.stringify(data, null, 2);
    downloadText('dsh-css-inspector-aliases.json', text, 'application/json');
    copyText(text);
    ui.status.textContent = `已导出配置：${state.configs.length} 个配置 / ${Object.keys(state.aliases).length} 个别名`;
  }

  function exportShareCode() {
    const code = encodeShareCode(buildExportData());
    copyText(code).then((ok) => {
      if (ok) {
        ui.status.textContent = `已复制分享码（${code.length} 字符）`;
      } else {
        prompt('复制分享码', code);
      }
    });
  }

  function importShareCode() {
    const code = prompt('粘贴分享码');
    if (code == null) return;
    if (!code.trim()) return;
    try {
      const data = decodeShareCode(code);
      const count = importAliases(data);
      ui.status.textContent = `已导入分享码：${count} 项`;
    } catch (error) {
      ui.status.textContent = `分享码导入失败：${error.message}`;
      alert(`分享码导入失败：${error.message}`);
    }
  }

  async function importFromUrl() {
    const url = prompt('输入 JSON / 分享码 URL');
    if (url == null) return;
    const trimmed = url.trim();
    if (!trimmed) return;
    try {
      let data = null;
      try {
        const parsed = new URL(trimmed, location.href);
        const codeParam = parsed.searchParams.get('dshve')
          || (parsed.hash.match(/dshve=([^&]+)/) ? decodeURIComponent(parsed.hash.match(/dshve=([^&]+)/)[1]) : '');
        if (codeParam) {
          data = decodeShareCode(codeParam);
        } else {
          const response = await fetch(parsed.href, { credentials: 'omit' });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const text = await response.text();
          try {
            data = JSON.parse(text);
          } catch (_) {
            data = decodeShareCode(text);
          }
        }
      } catch (_) {
        data = decodeShareCode(trimmed);
      }
      const count = importAliases(data);
      ui.status.textContent = `已从 URL 导入：${count} 项`;
    } catch (error) {
      ui.status.textContent = `URL 导入失败：${error.message}`;
      alert(`URL 导入失败：${error.message}`);
    }
  }

  function maybeImportFromLocation() {
    try {
      const params = new URLSearchParams(location.search);
      let code = params.get('dshve');
      if (!code && location.hash) {
        const match = location.hash.match(/dshve=([^&]+)/);
        if (match) code = decodeURIComponent(match[1]);
      }
      if (!code) return;
      const data = decodeShareCode(code);
      importAliases(data);
      if (ui && ui.status) ui.status.textContent = '已从 URL 自动导入配置';
    } catch (error) {
      console.warn('[DSH CSS Inspector] URL share import failed', error);
    }
  }

  function downloadText(filename, text, type) {
    try {
      const blob = new Blob([text], { type: type || 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return true;
    } catch (_) {
      return false;
    }
  }

  function onAliasFileChange(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || ''));
        const count = importAliases(data);
        ui.status.textContent = `已导入 ${count} 个别名`;
      } catch (error) {
        ui.status.textContent = `别名导入失败：${error.message}`;
        alert(`别名导入失败：${error.message}`);
      } finally {
        input.value = '';
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  function importAliases(data) {
    const incoming = data && data.aliases && typeof data.aliases === 'object'
      ? data.aliases
      : data;
    if (!incoming || typeof incoming !== 'object') {
      throw new Error('不是有效的别名 JSON');
    }
    let count = 0;
    for (const [name, value] of Object.entries(incoming)) {
      if (!name.startsWith('--') || !value || typeof value !== 'object') continue;
      state.aliases[name] = Object.assign({}, state.aliases[name] || {}, value);
      count += 1;
    }

    if (Array.isArray(data && data.overrides)) {
      state.overrides = new Map(data.overrides
        .filter((item) => item && typeof item.name === 'string')
        .map((item) => [item.name, { ...item }]));
      count += state.overrides.size;
      applyOverrides();
    }

    if (Array.isArray(data && data.componentOverrides)) {
      state.componentOverrides = new Map();
      for (const item of data.componentOverrides) {
        if (!item || typeof item.selector !== 'string' || typeof item.property !== 'string') continue;
        const key = componentOverrideKey(item.selector, item.property);
        state.componentOverrides.set(key, { ...item });
      }
      persistComponentOverrides();
      applyComponentOverrides();
      count += state.componentOverrides.size;
    }

    if (data && typeof data.defaultConfigId === 'string') {
      state.defaultConfigId = data.defaultConfigId;
      persistDefaultConfig();
    }

    if (Array.isArray(data && data.configs)) {
      for (const config of data.configs) {
        if (!config || typeof config !== 'object' || !config.id || !config.name) continue;
        const index = state.configs.findIndex((item) => item.id === config.id);
        if (index >= 0) state.configs[index] = config;
        else state.configs.push(config);
      }
      persistConfigs();
    }

    if (Array.isArray(data && data.groupOrder)) {
      state.groupOrder = data.groupOrder.filter((item) => typeof item === 'string');
    }
    if (data && data.tokenOrder && typeof data.tokenOrder === 'object') {
      for (const [groupId, names] of Object.entries(data.tokenOrder)) {
        if (typeof groupId !== 'string' || !Array.isArray(names)) continue;
        state.tokenOrder[groupId] = names.filter((item) => typeof item === 'string');
      }
    }
    persistOrder();

    if (data && data.groups && typeof data.groups === 'object') {
      for (const [groupId, value] of Object.entries(data.groups)) {
        if (typeof groupId !== 'string' || !value || typeof value !== 'object') continue;
        state.groupAliases[groupId] = Object.assign({}, state.groupAliases[groupId] || {}, value);
        count += 1;
      }
      persistGroupAliases();
    }

    if (Array.isArray(data && data.favorites)) {
      for (const name of data.favorites) {
        if (typeof name === 'string' && name.startsWith('--')) state.favorites.add(name);
      }
      persistFavorites();
    }
    if (Array.isArray(data && data.history)) {
      const merged = [];
      for (const name of data.history.concat(state.history)) {
        if (typeof name === 'string' && name.startsWith('--') && !merged.includes(name)) merged.push(name);
      }
      state.history = merged.slice(0, 80);
      persistHistory();
    }
    if (!count && !(Array.isArray(data && data.overrides) && data.overrides.length) && !(Array.isArray(data && data.componentOverrides) && data.componentOverrides.length) && !(Array.isArray(data && data.favorites) && data.favorites.length) && !(Array.isArray(data && data.history) && data.history.length) && !(data && data.groups && Object.keys(data.groups).length) && !(Array.isArray(data && data.groupOrder) && data.groupOrder.length) && !(data && data.tokenOrder && Object.keys(data.tokenOrder).length) && !(Array.isArray(data && data.configs) && data.configs.length) && typeof (data && data.defaultConfigId) !== 'string') {
      throw new Error('没有找到可导入的别名');
    }
    saveJSON(ALIAS_STORAGE_KEY, state.aliases);
    updateCollectionChips();
    updateConfigSelect();
    renderTokenList();
    renderChanges();
    return count;
  }

  // ---------------------------------------------------------------------------
  // CSS catalog
  // ---------------------------------------------------------------------------

  function isOfficialSheet(sheet) {
    try {
      const owner = sheet.ownerNode;
      if (!owner) return false;
      if (owner.id === OVERRIDE_STYLE_ID) return false;
      if (owner.dataset && owner.dataset.dshVe === '1') return false;
      const pluginCss = owner.dataset && owner.dataset.pluginCss;
      const plugin = owner.dataset && owner.dataset.plugin;
      if (pluginCss || plugin) {
        return isOfficialPluginId(pluginCss || plugin);
      }
      const href = String(sheet.href || '');
      if (!href) return false;
      if (!/\/assets\//.test(href)) return false;
      if (/\/assets\/index-[^/?#]+\.css/.test(href)) return true;
      return false;
    } catch (_) {
      return false;
    }
  }

  function sourceFromSheet(sheet) {
    const owner = sheet.ownerNode;
    const pluginCss = owner && owner.dataset ? owner.dataset.pluginCss : '';
    if (pluginCss) {
      const parts = String(pluginCss).split('/');
      return { id: pluginCss, label: parts[parts.length - 1] || pluginCss };
    }
    const href = String(sheet.href || '');
    const file = href.split('/').pop().split('?')[0];
    return { id: `link:${href}`, label: file || 'official.css' };
  }

  function buildCatalog() {
    state.groups = [];
    state.groupMap = new Map();
    state.rules = [];
    state.tokenMap = new Map();
    state.tokenUsage = new Map();
    state.tokenSeq = 0;

    const sheets = [];
    for (const sheet of Array.from(document.styleSheets)) {
      if (!isOfficialSheet(sheet)) continue;
      sheets.push(sheet);
    }

    let groupOrder = 0;
    for (const sheet of sheets) {
      const source = sourceFromSheet(sheet);
      let group = state.groupMap.get(source.id);
      if (!group) {
        group = {
          id: source.id,
          label: source.label,
          order: groupOrder,
          tokens: new Set(),
        };
        groupOrder += 1;
        state.groupMap.set(source.id, group);
        state.groups.push(group);
      }

      let rules;
      try {
        rules = sheet.cssRules;
      } catch (_) {
        continue;
      }
      walkRules(rules, [], (rule, conditions) => {
        const selectorText = rule.selectorText || '';
        if (!selectorText) return;
        const cls = classifySelector(selectorText);
        const ruleRecord = {
          selector: selectorText,
          style: rule.style,
          conditions,
          groupId: group.id,
          groupLabel: group.label,
          order: state.rules.length,
          dark: cls.dark,
          layer: cls.layer,
        };
        state.rules.push(ruleRecord);

        // Build a reverse index token -> rules that reference it. Used by the
        // panel-to-element highlight when hovering / selecting a token row.
        const usedByRule = new Set();
        collectUsedTokens(rule.style, usedByRule);
        for (const usedName of usedByRule) {
          let list = state.tokenUsage.get(usedName);
          if (!list) {
            list = [];
            state.tokenUsage.set(usedName, list);
          }
          list.push(ruleRecord);
        }

        // For token definitions, record the meaningful selector parts so light/dark
        // and :root/body layers are not contaminated by a selector list.
        const selectorParts = splitSelectorList(selectorText);
        const partInfos = selectorParts.length
          ? selectorParts.map((part) => ({ selector: part, ...classifySelector(part) }))
          : [{ selector: selectorText, ...cls }];

        const style = rule.style;
        if (!style) return;
        for (let i = 0; i < style.length; i += 1) {
          const name = style[i];
          if (!name || !name.startsWith('--')) continue;
          const value = style.getPropertyValue(name).trim();
          const important = style.getPropertyPriority(name) === 'important';

          let token = state.tokenMap.get(name);
          if (!token) {
            token = { name, defs: [], groupIds: new Set(), order: state.tokenSeq };
            state.tokenSeq += 1;
            state.tokenMap.set(name, token);
          }
          token.groupIds.add(group.id);
          group.tokens.add(name);

          for (const part of partInfos) {
            token.defs.push({
              value,
              important,
              selector: part.selector,
              dark: part.dark,
              layer: part.layer,
              groupId: group.id,
              groupLabel: group.label,
              order: ruleRecord.order,
            });
          }
        }
      });
    }

    state.groups.sort((a, b) => a.order - b.order);
  }

  function walkRules(rules, conditions, cb) {
    let list;
    try {
      list = rules;
    } catch (_) {
      return;
    }
    if (!list) return;
    for (let i = 0; i < list.length; i += 1) {
      let rule;
      try {
        rule = list[i];
      } catch (_) {
        continue;
      }
      if (!rule) continue;

      if (rule.selectorText && rule.style) {
        cb(rule, conditions);
        // CSS nesting support: recurse if this style rule itself has nested rules.
        if (rule.cssRules && rule.cssRules.length) {
          walkRules(rule.cssRules, conditions.concat([{ type: 'nested', text: rule.selectorText }]), cb);
        }
        continue;
      }

      const condition = describeGroupingRule(rule);
      if (condition && rule.cssRules && rule.cssRules.length) {
        walkRules(rule.cssRules, conditions.concat([condition]), cb);
      }
    }
  }

  function describeGroupingRule(rule) {
    try {
      if (window.CSSMediaRule && rule instanceof CSSMediaRule) {
        return { type: 'media', text: rule.conditionText || rule.media.mediaText };
      }
      if (window.CSSSupportsRule && rule instanceof CSSSupportsRule) {
        return { type: 'supports', text: rule.conditionText || '' };
      }
      if (window.CSSLayerBlockRule && rule instanceof CSSLayerBlockRule) {
        return { type: 'layer', text: rule.name || '' };
      }
      if (window.CSSContainerRule && rule instanceof CSSContainerRule) {
        return { type: 'container', text: rule.conditionText || '' };
      }
      const name = rule.constructor && rule.constructor.name ? rule.constructor.name : '';
      if (/Keyframes|FontFace|Page/.test(name)) return null;
      if (rule.cssRules && rule.cssRules.length) {
        return { type: 'unknown', text: name };
      }
    } catch (_) {
      return null;
    }
    return null;
  }

  function conditionsMatch(conditions) {
    for (const condition of conditions || []) {
      if (!condition) continue;
      if (condition.type === 'media') {
        try {
          if (!window.matchMedia(condition.text).matches) return false;
        } catch (_) {
          return true;
        }
      }
      if (condition.type === 'supports') {
        try {
          if (condition.text && !CSS.supports(condition.text)) return false;
        } catch (_) {
          return true;
        }
      }
      // layer / container / nested: keep permissive in MVP.
    }
    return true;
  }

  // ---------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------

  function persistFavorites() {
    saveJSON(FAVORITES_STORAGE_KEY, Array.from(state.favorites));
  }

  function persistHistory() {
    saveJSON(HISTORY_STORAGE_KEY, state.history);
  }

  function updateCollectionChips() {
    if (!ui) return;
    const favButton = ui.root.querySelector('[data-collection-filter="favorites"]');
    const historyButton = ui.root.querySelector('[data-collection-filter="history"]');
    if (favButton) {
      favButton.textContent = `收藏 ${state.favorites.size}`;
      favButton.classList.toggle('is-active', state.collectionFilter === 'favorites');
    }
    if (historyButton) {
      historyButton.textContent = `历史 ${state.history.length}`;
      historyButton.classList.toggle('is-active', state.collectionFilter === 'history');
    }
  }

  function toggleFavorite(name) {
    if (!name) return;
    if (state.favorites.has(name)) state.favorites.delete(name);
    else state.favorites.add(name);
    persistFavorites();
    updateCollectionChips();
    renderTokenList();
    ui.status.textContent = state.favorites.has(name) ? `已收藏 ${name}` : `已取消收藏 ${name}`;
  }

  function recordHistory(name) {
    if (!name) return;
    state.history = [name].concat(state.history.filter((item) => item !== name)).slice(0, 80);
    persistHistory();
    updateCollectionChips();
  }

  function collectionFilterMatches(token) {
    if (state.collectionFilter === 'favorites') return state.favorites.has(token.name);
    if (state.collectionFilter === 'history') return state.history.includes(token.name);
    return true;
  }

  function updateRefModeButtons() {
    if (!ui) return;
    const nodes = ui.root.querySelectorAll('[data-ref-mode]');
    for (const node of nodes) {
      const mode = node.dataset.refMode;
      node.classList.toggle('is-active', mode === state.refMode);
      if (state.selected) {
        const count = mode === 'effective' ? state.selectedTokensEffective.size : state.selectedTokensAll.size;
        node.textContent = `${mode === 'effective' ? '仅生效' : '全部引用'} ${count}`;
      } else {
        node.textContent = mode === 'effective' ? '仅生效' : '全部引用';
      }
    }
  }

  function updateFilterTags() {
    const nodes = ui.root.querySelectorAll('[data-type-filter]');
    for (const node of nodes) {
      node.classList.toggle('is-active', node.dataset.typeFilter === state.typeFilter);
    }
  }

  function renderAll() {
    updateFilterTags();
    updateRefModeButtons();
    updateCollectionChips();
    updateConfigSelect();
    updateSelectedScope();
    renderTokenList();
    renderElementPane();
    renderChanges();
    if (state.tab === 'colors') renderColorBoard();
    if (state.tab === 'properties') renderPropertyPane();
    updateActiveButtons();
    updateUndoButtons();
  }

  function updateActiveButtons() {
    const button = ui.root.querySelector('[data-action="toggle-active"]');
    if (button) button.classList.toggle('is-on', state.active);
  }

  function toggleAutoplay() {
    if (state.autoplayOn) stopAutoplay();
    else startAutoplay();
  }

  function startAutoplay() {
    stopAutoplay();
    const rows = Array.from(ui.tokenList.querySelectorAll('.ve-token[data-token]'));
    if (!rows.length) {
      ui.status.textContent = '没有可自动播放的 token';
      return;
    }
    const intervalInput = ui.root.querySelector('[data-role="autoplay-interval"]');
    let interval = Number.parseInt(intervalInput && intervalInput.value, 10);
    if (!Number.isFinite(interval) || interval < 300) interval = 1200;

    state.autoplayRows = rows;
    state.autoplayIndex = -1;
    state.autoplayOn = true;
    const button = ui.root.querySelector('[data-action="toggle-autoplay"]');
    if (button) {
      button.textContent = '⏸';
      button.classList.add('is-on');
    }
    state.autoplayTimer = setInterval(tickAutoplay, interval);
    tickAutoplay();
  }

  function tickAutoplay() {
    if (!state.autoplayOn) return;
    const rows = state.autoplayRows.filter((row) => row && row.isConnected);
    if (!rows.length) {
      stopAutoplay();
      return;
    }
    for (const row of rows) row.classList.remove('is-autoplay');
    state.autoplayIndex = (state.autoplayIndex + 1) % rows.length;
    const row = rows[state.autoplayIndex];

    // Make sure the current row is visible: if it belongs to a collapsed
    // group, open that group first, then scroll to the row.
    const group = row.closest('.ve-group');
    if (group) focusGroup(group);

    row.classList.add('is-autoplay');
    row.scrollIntoView({ block: 'center', behavior: 'auto' });
    highlightTokenElements(row.dataset.token, { duration: 1500 });
    ui.status.textContent = `自动播放：${row.dataset.token || ''}`;
  }

  function stopAutoplay() {
    if (state.autoplayTimer) {
      clearInterval(state.autoplayTimer);
      state.autoplayTimer = null;
    }
    state.autoplayOn = false;
    state.autoplayIndex = -1;
    state.autoplayRows = [];
    if (ui && ui.tokenList) {
      const activeRows = ui.tokenList.querySelectorAll('.ve-token.is-autoplay');
      for (const row of activeRows) row.classList.remove('is-autoplay');
    }
    if (ui) {
      const button = ui.root.querySelector('[data-action="toggle-autoplay"]');
      if (button) {
        button.textContent = '▶';
        button.classList.remove('is-on');
      }
    }
  }

  function renderTokenList() {
    stopAutoplay();
    const query = state.search.trim().toLowerCase();
    const focusFilter = Boolean(query) || state.typeFilter !== 'all';
    ui.tokenList.innerHTML = '';
    let visibleCount = 0;
    let renderedGroupIndex = 0;
    const historyRank = new Map(state.history.map((name, index) => [name, index]));

    if (state.selectedFilter) {
      const banner = el('div', 've-lock-banner');
      const modeLabel = state.refMode === 'effective' ? '仅生效' : '全部引用';
      const relationLabel = state.selectedTokenRelation === 'self' ? '' : ' · 祖先';
      const text = el('span', '', `已锁定：选中元素相关 ${state.selectedTokens.size} 项（${modeLabel}${relationLabel}）`);
      const unlock = el('button', 've-mini', '解除锁定');
      unlock.type = 'button';
      unlock.dataset.action = 'unlock-selected';
      banner.appendChild(text);
      banner.appendChild(unlock);
      ui.tokenList.appendChild(banner);
    }

    // Favorites / history are virtual sections, not source-file sections.
    if (state.collectionFilter !== 'all') {
      const sourceNames = state.collectionFilter === 'favorites'
        ? Array.from(state.favorites)
        : state.history.slice();
      const tokens = sourceNames
        .map((name) => state.tokenMap.get(name))
        .filter(Boolean)
        .filter((token) => !state.selectedFilter || state.selectedTokens.has(token.name))
        .filter((token) => state.typeFilter === 'all' || detectTokenType(token) === state.typeFilter)
        .filter((token) => {
          if (!query) return true;
          const alias = state.aliases[token.name] || {};
          const hay = [token.name, alias.short, alias.zh, alias.en].filter(Boolean).join(' ').toLowerCase();
          return hay.includes(query);
        });

      if (!tokens.length) {
        ui.tokenList.appendChild(el('div', 've-empty', `没有匹配的官方 token · ${state.collectionFilter === 'favorites' ? '收藏' : '历史'}。`));
        return;
      }

      const section = el('section', 've-group is-collection');
      const head = el('button', 've-group-head');
      head.type = 'button';
      const label = state.collectionFilter === 'favorites' ? '收藏' : '历史';
      head.innerHTML = `<span class="ve-group-title">${label}</span><span class="ve-group-count">${tokens.length}</span>`;
      section.appendChild(head);
      const body = el('div', 've-group-body');
      for (const token of tokens) body.appendChild(renderTokenRow(token));
      section.appendChild(body);
      ui.tokenList.appendChild(section);
      return;
    }

    for (const group of orderedGroups()) {
      const names = orderedTokenNames(group.id, Array.from(group.tokens));
      const tokens = names
        .map((name) => state.tokenMap.get(name))
        .filter(Boolean)
        .filter((token) => !state.selectedFilter || state.selectedTokens.has(token.name))
        .filter(collectionFilterMatches)
        .filter((token) => state.typeFilter === 'all' || detectTokenType(token) === state.typeFilter)
        .filter((token) => {
          if (!query) return true;
          const alias = state.aliases[token.name] || {};
          const hay = [token.name, alias.short, alias.zh, alias.en].filter(Boolean).join(' ').toLowerCase();
          return hay.includes(query);
        });
      if (!tokens.length) continue;
      visibleCount += tokens.length;

      const section = el('section', 've-group');
      section.dataset.group = group.id;

      const head = el('button', 've-group-head');
      head.type = 'button';
      head.title = fullGroupLabel(group);
      head.innerHTML = `<span class="ve-drag-dot" draggable="true" data-group-drag="${escapeHtml(group.id)}" title="拖动排序">⠿</span><span class="ve-group-title">${escapeHtml(friendlyGroupName(group))}</span><span class="ve-group-count">${tokens.length}</span>`;
      section.appendChild(head);

      const body = el('div', 've-group-body');
      for (const token of tokens) {
        const row = renderTokenRow(token);
        if (state.selectedFilter && state.selectedTokens.has(token.name)) row.classList.add('is-locked');
        body.appendChild(row);
      }
      section.appendChild(body);

      // Locked selection mode: every visible group that contains selected
      // tokens stays expanded. Normal mode keeps the usual first-group-open
      // behavior.
      if (state.selectedFilter) {
        section.classList.add('is-locked');
      } else if (!focusFilter && renderedGroupIndex > 0) {
        section.classList.add('is-collapsed');
      }
      renderedGroupIndex += 1;
      ui.tokenList.appendChild(section);
    }

    if (!visibleCount) {
      const typeName = state.typeFilter === 'all' ? '' : `（${(TOKEN_TYPE_META[state.typeFilter] || {}).title || state.typeFilter}）`;
      const collectionName = state.collectionFilter === 'favorites' ? '收藏' : state.collectionFilter === 'history' ? '历史' : '';
      ui.tokenList.appendChild(el('div', 've-empty', `没有匹配的官方 token${typeName}${collectionName ? ` · ${collectionName}` : ''}。`));
    }
  }

  function renderTokenRow(token) {
    const row = el('div', 've-token');
    row.dataset.token = token.name;

    const nameNode = el('div', 've-token-name');
    nameNode.dataset.token = token.name;
    const typeMeta = tokenTypeMeta(token);
    nameNode.title = `${typeMeta.title} · ${fullNameLabel(token.name)}`;
    const alias = friendlyName(token.name);
    const isFavorite = state.favorites.has(token.name);
    const favorite = `<span class="ve-fav ${isFavorite ? 'is-fav' : ''}" data-fav-token="${escapeHtml(token.name)}" title="${isFavorite ? '取消收藏' : '收藏'}">${isFavorite ? '★' : '☆'}</span>`;
    const dragHandle = `<span class="ve-token-drag" draggable="true" data-token-drag="${escapeHtml(token.name)}" title="拖动排序">⠿</span>`;
    nameNode.innerHTML = `${dragHandle}${favorite}<span class="ve-type-badge ${typeMeta.className}" title="${escapeHtml(typeMeta.title)}">${escapeHtml(typeMeta.label)}</span>${escapeHtml(alias)}<small>${escapeHtml(token.name)}</small>`;
    row.appendChild(nameNode);

    const values = el('div', 've-token-values');

    const lightDef = pickTokenDef(token, 'light');
    const darkDef = pickTokenDef(token, 'dark');
    const showDark = Boolean(darkDef && (darkDef.value !== (lightDef && lightDef.value)));

    values.appendChild(renderTokenInput(token, 'light', lightDef));
    if (showDark) values.appendChild(renderTokenInput(token, 'dark', darkDef));

    row.appendChild(values);
    return row;
  }

  function renderTokenInput(token, mode, def) {
    const wrap = el('label', 've-val');
    wrap.title = mode === 'light' ? '浅色 / 默认值' : '暗色值';
    wrap.appendChild(el('span', '', mode === 'light' ? 'L' : 'D'));

    const input = el('input', 've-input');
    input.type = 'text';
    input.spellcheck = false;
    input.dataset.token = token.name;
    input.dataset.mode = mode;
    const value = currentTokenValue(token, mode, def);
    input.value = value == null ? '' : String(value);
    input.classList.toggle('is-dirty', isOverrideDirty(token.name, mode));
    wrap.appendChild(input);
    return wrap;
  }

  function pickTokenDef(token, mode) {
    const defs = token.defs || [];
    if (mode === 'dark') {
      return defs.find((d) => d.dark) || null;
    }
    return defs.find((d) => !d.dark && d.layer === 'body')
      || defs.find((d) => !d.dark && d.layer === 'root')
      || defs.find((d) => !d.dark)
      || null;
  }

  function tokenOriginalValue(token, mode) {
    const def = pickTokenDef(token, mode);
    return def ? def.value : '';
  }

  function currentTokenValue(token, mode, def) {
    const override = state.overrides.get(token.name);
    if (override && override[mode] != null && isOverrideDirty(token.name, mode)) return override[mode];
    const resolvedDef = def || pickTokenDef(token, mode);
    return resolvedDef ? resolvedDef.value : '';
  }

  function tokenLayer(token) {
    const defs = token.defs || [];
    if (defs.some((d) => d.layer === 'root' && !d.dark)) return 'root';
    return 'body';
  }

  function isOverrideDirty(name, mode) {
    const override = state.overrides.get(name);
    if (!override) return false;
    return mode === 'light' ? Boolean(override.dirtyLight) : Boolean(override.dirtyDark);
  }

  function writeOverride(name, mode, value, options) {
    const token = state.tokenMap.get(name);
    if (!token) return false;
    const opts = options || {};
    const originalLight = tokenOriginalValue(token, 'light');
    const originalDark = tokenOriginalValue(token, 'dark') || originalLight;
    const layer = tokenLayer(token);

    let override = state.overrides.get(name);
    if (!override) {
      override = {
        name,
        layer,
        light: originalLight,
        dark: originalDark,
        dirtyLight: false,
        dirtyDark: false,
      };
    } else {
      override.layer = layer;
    }

    if (mode === 'light') {
      override.light = value;
      override.dirtyLight = value !== originalLight;
    } else {
      override.dark = value;
      override.dirtyDark = value !== originalDark;
    }

    // Persistent sync mirrors the configured direction only. Setting
    // liveSync:false lets bulk operations work without recursively syncing.
    if (opts.liveSync !== false && state.syncLive) {
      if (state.syncDir === 'light2dark' && mode === 'light') {
        override.dark = value;
        override.dirtyDark = value !== originalDark;
      } else if (state.syncDir === 'dark2light' && mode === 'dark') {
        override.light = value;
        override.dirtyLight = value !== originalLight;
      }
    }

    if (!override.dirtyLight && !override.dirtyDark) {
      state.overrides.delete(name);
    } else {
      state.overrides.set(name, override);
    }
    return true;
  }

  function setOverride(name, mode, value) {
    if (!writeOverride(name, mode, value)) return;
    recordHistory(name);
    applyOverrides();
    renderChanges();
    updateUndoButtons();
    updatePairedInput(name, mode);
  }

  function updatePairedInput(name, changedMode) {
    const otherMode = changedMode === 'light' ? 'dark' : 'light';
    const token = state.tokenMap.get(name);
    if (!token) return;
    const escaped = window.CSS && typeof CSS.escape === 'function' ? CSS.escape(name) : name.replace(/"/g, '\\"');
    const input = ui.tokenList.querySelector(`.ve-input[data-token="${escaped}"][data-mode="${otherMode}"]`);
    if (!input) return;
    input.value = currentTokenValue(token, otherMode);
    input.classList.toggle('is-dirty', isOverrideDirty(name, otherMode));
  }

  function resetToken(name) {
    if (!state.overrides.has(name)) return;
    pushUndoSnapshot();
    state.overrides.delete(name);
    applyOverrides();
    renderTokenList();
    renderChanges();
    renderElementPane();
    updateUndoButtons();
  }

  function clearOverrides() {
    if (state.overrides.size === 0) return;
    if (!confirm(`清空 ${state.overrides.size} 个 token 修改？`)) return;
    pushUndoSnapshot();
    state.overrides.clear();
    applyOverrides();
    renderTokenList();
    renderChanges();
    renderElementPane();
    updateUndoButtons();
  }

  function applyOverrides() {
    const rootLines = [];
    const bodyLines = [];
    const darkLines = [];

    for (const override of state.overrides.values()) {
      if (override.dirtyLight) {
        const line = `  ${override.name}: ${override.light};`;
        if (override.layer === 'root') rootLines.push(line);
        else bodyLines.push(line);
      }
      if (override.dirtyDark) {
        darkLines.push(`  ${override.name}: ${override.dark};`);
      }
    }

    const blocks = [];
    if (rootLines.length) blocks.push(`html:root {\n${rootLines.join('\n')}\n}`);
    if (bodyLines.length) blocks.push(`html body {\n${bodyLines.join('\n')}\n}`);
    if (darkLines.length) blocks.push(`html body[data-ds-dark-theme] {\n${darkLines.join('\n')}\n}`);

    let style = document.getElementById(OVERRIDE_STYLE_ID);
    if (!style) {
      style = document.createElement('style');
      style.id = OVERRIDE_STYLE_ID;
      style.dataset.dshVe = '1';
      document.head.appendChild(style);
    }
    style.textContent = blocks.join('\n\n');
  }

  function colorToHex(value) {
    if (!value || typeof value !== 'string') return '';
    if (value.includes('var(') || value.includes('color-mix')) return '';
    const probe = document.createElement('span');
    probe.style.color = value;
    if (!probe.style.color) return '';
    document.body.appendChild(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    const match = computed.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (!match) return '';
    return '#' + [match[1], match[2], match[3]]
      .map((part) => Math.max(0, Math.min(255, Number(part))).toString(16).padStart(2, '0'))
      .join('');
  }

  function resolveTokenColor(name, mode, seen) {
    const token = state.tokenMap.get(name);
    if (!token) return '';
    const visited = seen || new Set();
    if (visited.has(name)) return '';
    visited.add(name);

    const raw = currentTokenValue(token, mode) || currentTokenValue(token, 'light');
    if (!raw) return '';

    const varMatch = raw.match(/^var\(\s*(--[\w-]+)(?:\s*,[^)]*)?\)$/);
    if (varMatch) return resolveTokenColor(varMatch[1], mode, visited);

    if (raw.includes('color-mix') || raw.includes('var(')) {
      const computed = getComputedStyle(document.body).getPropertyValue(name).trim();
      return colorToHex(computed);
    }
    return colorToHex(raw);
  }

  function renderColorBoard() {
    if (!ui || !ui.colorList) return;
    ui.colorList.innerHTML = '';

    const colors = Array.from(state.tokenMap.values())
      .filter((token) => detectTokenType(token) === 'color')
      .sort((left, right) => left.order - right.order);

    if (!colors.length) {
      ui.colorList.appendChild(el('div', 've-empty', '当前没有识别到颜色 token。'));
      return;
    }

    const modified = colors.filter((token) => state.overrides.has(token.name));
    const favorites = colors.filter((token) => state.favorites.has(token.name));
    const rest = colors.filter((token) => !state.overrides.has(token.name) && !state.favorites.has(token.name));

    const sections = [
      ['已修改颜色', modified],
      ['收藏颜色', favorites],
      ['全部颜色', rest],
    ];

    for (const [label, tokens] of sections) {
      if (!tokens.length) continue;
      ui.colorList.appendChild(renderColorSection(label, tokens));
    }
  }

  function renderColorSection(label, tokens) {
    const section = el('section', 've-color-section');
    section.appendChild(el('div', 've-color-section-head', `${label} (${tokens.length})`));
    const grid = el('div', 've-color-grid');
    for (const token of tokens) grid.appendChild(renderColorCard(token));
    section.appendChild(grid);
    return section;
  }

  function renderColorCard(token) {
    const card = el('div', 've-color-card');
    card.dataset.colorToken = token.name;
    card.title = fullNameLabel(token.name);

    const swatch = el('div', 've-color-swatch');
    let resolved = '';
    try {
      resolved = getComputedStyle(document.body).getPropertyValue(token.name).trim();
    } catch (_) {
      resolved = '';
    }
    let displayColor = resolved;
    try {
      if (!displayColor || !CSS.supports('color', displayColor)) displayColor = `var(${token.name})`;
    } catch (_) {
      displayColor = `var(${token.name})`;
    }
    swatch.style.background = displayColor;
    card.appendChild(swatch);

    const info = el('div', 've-color-info');
    info.appendChild(el('div', 've-color-name', friendlyName(token.name)));
    info.appendChild(el('div', 've-color-full', token.name));

    const light = currentTokenValue(token, 'light');
    const dark = currentTokenValue(token, 'dark') || light;
    info.appendChild(el('div', 've-color-values', `L: ${light || '—'}   D: ${dark || '—'}`));
    card.appendChild(info);

    const quick = el('div', 've-color-quick');
    const lightHex = resolveTokenColor(token.name, 'light');
    const darkHex = resolveTokenColor(token.name, 'dark');
    if (lightHex) quick.appendChild(renderColorQuickInput(token, 'light', lightHex));
    if (darkHex && darkHex !== lightHex) quick.appendChild(renderColorQuickInput(token, 'dark', darkHex));
    if (quick.children.length) card.appendChild(quick);
    return card;
  }

  function renderColorQuickInput(token, mode, hex) {
    const wrap = el('label', 've-color-quick-item');
    wrap.title = mode === 'light' ? '浅色值' : '暗色值';
    wrap.appendChild(el('span', '', mode === 'light' ? 'L' : 'D'));
    const input = el('input', 've-color-input');
    input.type = 'color';
    input.value = hex;
    input.dataset.colorInput = '1';
    input.dataset.colorToken = token.name;
    input.dataset.colorMode = mode;
    wrap.appendChild(input);
    return wrap;
  }

  function componentOverrideKey(selector, property) {
    return `${selector}@@${property}`;
  }

  function applyComponentOverrides() {
    const grouped = new Map();
    for (const override of state.componentOverrides.values()) {
      if (!override.selector || !override.property) continue;
      let lines = grouped.get(override.selector);
      if (!lines) {
        lines = [];
        grouped.set(override.selector, lines);
      }
      lines.push(`  ${override.property}: ${override.value}${override.important ? ' !important' : ''};`);
    }

    const blocks = [];
    for (const [selector, lines] of grouped) {
      blocks.push(`${selector} {\n${lines.join('\n')}\n}`);
    }

    let style = document.getElementById(COMPONENT_OVERRIDE_STYLE_ID);
    if (!style && blocks.length) {
      style = document.createElement('style');
      style.id = COMPONENT_OVERRIDE_STYLE_ID;
      style.dataset.dshVe = '1';
      document.head.appendChild(style);
    }
    if (!style) return;
    style.textContent = blocks.join('\n\n');
    if (!blocks.length) style.remove();
  }

  function persistComponentOverrides() {
    saveJSON(COMPONENT_OVERRIDES_STORAGE_KEY, Object.fromEntries(state.componentOverrides));
  }

  function applyDensityPreset(name) {
    const preset = DENSITY_PRESETS[name];
    if (!preset) return;
    for (const key of state.densityPresetKeys) state.componentOverrides.delete(key);
    state.densityPresetKeys = [];
    for (const entry of preset) {
      const key = componentOverrideKey(entry.selector, entry.property);
      state.componentOverrides.set(key, {
        selector: entry.selector,
        property: entry.property,
        value: entry.value,
        important: Boolean(entry.important),
      });
      state.densityPresetKeys.push(key);
    }
    state.densityPreset = name;
    persistComponentOverrides();
    applyComponentOverrides();
    renderPropertyPane();
    renderChanges();
    ui.status.textContent = name === 'tight' ? '已应用极密 Markdown 预设' : '已应用紧凑 Markdown 预设';
  }

  function clearDensityPreset() {
    if (state.densityPresetKeys.length) {
      for (const key of state.densityPresetKeys) state.componentOverrides.delete(key);
    }
    state.densityPresetKeys = [];
    state.densityPreset = '';
    persistComponentOverrides();
    applyComponentOverrides();
    renderPropertyPane();
    renderChanges();
    ui.status.textContent = '已恢复默认 Markdown 密度';
  }

  function setComponentOverride(selector, property, value, important) {
    const key = componentOverrideKey(selector, property);
    if (!selector || !property) return;
    if (value === '') state.componentOverrides.delete(key);
    else {
      state.componentOverrides.set(key, {
        selector,
        property,
        value,
        important: Boolean(important),
      });
    }
    persistComponentOverrides();
    applyComponentOverrides();
    const row = ui.propertyList && ui.propertyList.querySelector(`[data-prop-key="${CSS.escape(key)}"]`);
    if (row) row.classList.toggle('is-dirty', state.componentOverrides.has(key));
    renderChanges();
  }

  function resetComponentOverride(key) {
    if (!state.componentOverrides.has(key)) return;
    pushUndoSnapshot();
    state.componentOverrides.delete(key);
    persistComponentOverrides();
    applyComponentOverrides();
    renderPropertyPane();
    renderChanges();
  }

  function collectPropertyRows(query) {
    const rows = [];
    const lowerQuery = String(query || '').trim().toLowerCase();
    for (const rule of state.rules) {
      const declarations = parseCssDeclarations(rule.style && rule.style.cssText ? rule.style.cssText : '');
      for (const declaration of declarations) {
        if (!declaration.property || !declaration.value) continue;
        if (lowerQuery) {
          const hay = `${rule.selector} ${declaration.property} ${declaration.value} ${rule.groupLabel}`.toLowerCase();
          if (!hay.includes(lowerQuery)) continue;
        }
        rows.push({
          selector: rule.selector,
          property: declaration.property,
          value: declaration.value,
          important: declaration.important,
          order: rule.order,
          groupLabel: rule.groupLabel,
        });
        if (rows.length >= 400) return rows;
      }
    }
    return rows;
  }

  function renderPropertyPane() {
    if (!ui || !ui.propertyList) return;
    ui.propertyList.innerHTML = '';
    const rows = collectPropertyRows(state.propertySearch);
    if (!rows.length) {
      ui.propertyList.appendChild(el('div', 've-empty', '没有匹配的 CSS 属性。可以搜 margin / padding / line-height / height 等。'));
      return;
    }

    for (const row of rows) {
      const key = componentOverrideKey(row.selector, row.property);
      const override = state.componentOverrides.get(key);
      const item = el('div', 've-prop');
      item.dataset.propKey = key;
      if (override) item.classList.add('is-dirty');

      const selectorNode = el('div', 've-prop-sel', row.selector);
      selectorNode.dataset.propSelector = row.selector;
      selectorNode.title = row.selector;
      item.appendChild(selectorNode);

      const decl = el('div', 've-prop-decl');
      decl.appendChild(el('span', 've-prop-name', row.property));

      const input = el('input', 've-prop-input');
      input.type = 'text';
      input.spellcheck = false;
      input.value = override ? override.value : row.value;
      input.dataset.propInput = '1';
      input.dataset.selector = row.selector;
      input.dataset.property = row.property;
      input.dataset.originalValue = row.value;
      decl.appendChild(input);

      const importantWrap = el('label', 've-prop-important');
      const importantInput = document.createElement('input');
      importantInput.type = 'checkbox';
      importantInput.checked = override ? override.important : row.important;
      importantInput.dataset.propImportant = '1';
      importantWrap.appendChild(importantInput);
      importantWrap.appendChild(document.createTextNode('!'));
      decl.appendChild(importantWrap);

      const reset = el('button', 've-mini', '↺');
      reset.type = 'button';
      reset.title = '重置此属性';
      reset.dataset.action = 'reset-prop';
      reset.dataset.propKey = key;
      decl.appendChild(reset);

      item.appendChild(decl);
      item.appendChild(el('div', 've-prop-src', `${row.groupLabel || ''} · #${row.order}`));
      ui.propertyList.appendChild(item);
    }
  }

  function renderChanges() {
    const total = state.overrides.size + state.directEdits.size + state.componentOverrides.size;
    const tab = ui.root.querySelector('[data-tab="changes"]');
    if (tab) tab.textContent = `修改 (${total})`;
    ui.changesList.innerHTML = '';

    if (!total) {
      ui.changesList.appendChild(el('div', 've-empty', '还没有修改。编辑 token 或直接编辑元素后会自动出现在这里。'));
      return;
    }

    for (const override of state.overrides.values()) {
      const row = el('div', 've-change');
      const info = el('div');
      const name = el('div', 've-change-name', override.name);
      const values = [];
      if (override.dirtyLight) values.push(`L: ${override.light}`);
      if (override.dirtyDark) values.push(`D: ${override.dark}`);
      const val = el('div', 've-change-val', values.join('  |  '));
      info.appendChild(name);
      info.appendChild(val);
      row.appendChild(info);

      const reset = el('button', 've-mini', '重置');
      reset.dataset.action = 'reset-token';
      reset.dataset.token = override.name;
      row.appendChild(reset);
      ui.changesList.appendChild(row);
    }

    if (state.directEdits.size) {
      const section = el('section', 've-section');
      const head = el('div', 've-section-head', `直接编辑 (${state.directEdits.size})`);
      section.appendChild(head);

      for (const edit of state.directEdits.values()) {
        const row = el('div', 've-change');
        const info = el('div');
        const name = el('div', 've-change-name', `直接编辑 · ${edit.selector || '元素'}`);
        const val = el('div', 've-change-val', describeDirectEdit(edit));
        info.appendChild(name);
        info.appendChild(val);
        row.appendChild(info);

        const reset = el('button', 've-mini', '重置');
        reset.dataset.action = 'reset-direct-edit';
        reset.dataset.directId = edit.id;
        row.appendChild(reset);
        section.appendChild(row);
      }

      const clear = el('button', 've-mini', '清空直接编辑');
      clear.dataset.action = 'clear-direct-edits';
      clear.style.margin = '8px';
      section.appendChild(clear);
      ui.changesList.appendChild(section);
    }

    if (state.componentOverrides.size) {
      const section = el('section', 've-section');
      section.appendChild(el('div', 've-section-head', `组件属性 (${state.componentOverrides.size})`));
      for (const override of state.componentOverrides.values()) {
        const key = componentOverrideKey(override.selector, override.property);
        const row = el('div', 've-change');
        const info = el('div');
        info.appendChild(el('div', 've-change-name', `${override.selector} · ${override.property}`));
        info.appendChild(el('div', 've-change-val', `${override.value}${override.important ? ' !important' : ''}`));
        row.appendChild(info);
        const reset = el('button', 've-mini', '重置');
        reset.dataset.action = 'reset-prop';
        reset.dataset.propKey = key;
        row.appendChild(reset);
        section.appendChild(row);
      }
      ui.changesList.appendChild(section);
    }
  }

  function renderElementPane() {
    if (!ui || !ui.elementList) return;
    const element = state.selected;
    ui.elementList.innerHTML = '';

    if (!element) {
      ui.elementList.appendChild(el('div', 've-empty', '开启扫描模式后，点击页面元素查看信息。'));
      return;
    }

    const rect = element.getBoundingClientRect();
    const card = el('div', 've-element-card');
    const title = el('div', 've-element-title', describeElement(element));
    const meta = el('div', 've-element-meta');
    meta.innerHTML = [
      `size: <span class="ve-v">${Math.round(rect.width)} × ${Math.round(rect.height)}</span>`,
      `position: <span class="ve-v">${Math.round(rect.left)}, ${Math.round(rect.top)}</span>`,
      element.getAttribute('data-dsh-surface') ? `surface: <span class="ve-v">${escapeHtml(element.getAttribute('data-dsh-surface'))}</span>` : '',
      element.getAttribute('data-dsh-part') ? `part: <span class="ve-v">${escapeHtml(element.getAttribute('data-dsh-part'))}</span>` : '',
      element.getAttribute('data-dsh-plugin') ? `plugin: <span class="ve-v">${escapeHtml(element.getAttribute('data-dsh-plugin'))}</span>` : '',
    ].filter(Boolean).join('<br>');
    card.appendChild(title);
    card.appendChild(meta);
    ui.elementList.appendChild(card);

    const matched = getMatchedRules(element);
    const tokenSet = new Set();
    for (const rule of matched) collectUsedTokens(rule.style, tokenSet);

    const tokenSection = el('section', 've-section');
    const tokenHead = el('div', 've-section-head', `用到的 token (${tokenSet.size})`);
    tokenSection.appendChild(tokenHead);
    const chips = el('div', 've-chips');
    for (const name of Array.from(tokenSet).sort()) {
      const chip = el('button', 've-chip', name);
      chip.type = 'button';
      chip.dataset.tokenChip = name;
      chip.title = fullNameLabel(name);
      chips.appendChild(chip);
    }
    tokenSection.appendChild(chips);
    ui.elementList.appendChild(tokenSection);

    const rulesSection = el('section', 've-section');
    const rulesHead = el('div', 've-section-head', `命中规则 (${matched.length})`);
    rulesSection.appendChild(rulesHead);
    const limited = matched.slice(-80).reverse();
    for (const rule of limited) {
      const row = el('div', 've-rule');
      const sel = el('div', 've-rule-sel', rule.selector);
      const src = el('div', 've-rule-src', `${rule.groupLabel} · #${rule.order}`);
      const used = new Set();
      collectUsedTokens(rule.style, used);
      row.appendChild(sel);
      row.appendChild(src);
      if (used.size) {
        const chipWrap = el('div', 've-chips');
        for (const name of used) {
          const chip = el('button', 've-chip', name);
          chip.type = 'button';
          chip.dataset.tokenChip = name;
          chip.title = fullNameLabel(name);
          chipWrap.appendChild(chip);
        }
        row.appendChild(chipWrap);
      }
      rulesSection.appendChild(row);
    }
    ui.elementList.appendChild(rulesSection);
  }

  function getMatchedRules(element) {
    const matched = [];
    for (const rule of state.rules) {
      if (!conditionsMatch(rule.conditions)) continue;
      try {
        if (element.matches(rule.selector)) matched.push(rule);
      } catch (_) {
        // Invalid / unsupported selector: ignore in MVP.
      }
    }
    return matched;
  }

  function collectUsedTokens(style, out) {
    if (!style || !out) return;
    const texts = [];

    // cssText is the reliable path for shorthand declarations:
    // `background: var(--x)`, `border: 1px solid var(--y)` and
    // `border-radius: var(--z)` are often expanded to longhands whose
    // getPropertyValue() is empty, so iterating property names alone misses them.
    if (style.cssText) texts.push(style.cssText);
    for (let i = 0; i < style.length; i += 1) {
      const value = style.getPropertyValue(style[i]);
      if (value) texts.push(value);
    }

    const re = /var\(\s*(--[\w-]+)/g;
    for (const text of texts) {
      let match;
      re.lastIndex = 0;
      while ((match = re.exec(text))) out.add(match[1]);
    }
  }

  function focusLockedToken() {
    if (!state.selectedFilter) return;
    const row = ui.tokenList.querySelector('.ve-token.is-locked');
    if (!row) return;
    requestAnimationFrame(() => {
      row.scrollIntoView({ block: 'center', behavior: 'auto' });
      row.classList.add('is-flash');
      setTimeout(() => row.classList.remove('is-flash'), 1400);
    });
  }

  function revealToken(name) {
    recordHistory(name);
    setTab('tokens');
    state.typeFilter = 'all';
    updateFilterTags();
    state.search = name;
    ui.search.value = name;
    renderTokenList();

    // Select the text so the user can immediately type another query and
    // replace the chip-filled token name.
    ui.search.focus();
    if (typeof ui.search.select === 'function') ui.search.select();

    const escaped = window.CSS && typeof CSS.escape === 'function' ? CSS.escape(name) : name.replace(/"/g, '\\"');
    const row = ui.tokenList.querySelector(`.ve-token[data-token="${escaped}"]`);
    if (row) {
      row.scrollIntoView({ block: 'center', behavior: 'smooth' });
      row.style.outline = '1px solid #f59e0b';
      setTimeout(() => { row.style.outline = ''; }, 1400);
    }
    highlightTokenElements(name, { duration: 2500 });
  }

  // ---------------------------------------------------------------------------
  // Export
  // ---------------------------------------------------------------------------

  function exportStylus() {
    const css = generateStylusCSS();
    copyText(css).then((ok) => {
      ui.status.textContent = ok ? `已复制 ${state.overrides.size + state.directEdits.size + state.componentOverrides.size} 条修改到剪贴板` : '复制失败，请手动复制';
      if (!ok) {
        prompt('复制失败，请手动复制：', css);
      }
    });
  }

  function generateStylusCSS() {
    if (!state.overrides.size && !state.directEdits.size && !state.componentOverrides.size) {
      return '/* DSH CSS Inspector: 暂无修改 */\n';
    }

    const rootLines = [];
    const bodyLines = [];
    const darkLines = [];
    const comments = [];

    for (const override of state.overrides.values()) {
      const alias = state.aliases[override.name];
      const friendly = alias && (alias.short || alias.zh || alias.en);
      const comment = friendly ? `  /* ${friendly} */` : '';
      if (override.dirtyLight) {
        const line = `  ${override.name}: ${override.light};${comment}`;
        if (override.layer === 'root') rootLines.push(line);
        else bodyLines.push(line);
      }
      if (override.dirtyDark) {
        darkLines.push(`  ${override.name}: ${override.dark};${comment}`);
      }
      comments.push(`${override.name} -> L:${override.dirtyLight ? override.light : '(unchanged)'} D:${override.dirtyDark ? override.dark : '(unchanged)'}`);
    }

    const parts = [];
    parts.push('/* =============================================================');
    parts.push(' * DSH CSS Inspector overrides');
    parts.push(` * generated: ${new Date().toISOString()}`);
    parts.push(` * changes: ${state.overrides.size + state.directEdits.size + state.componentOverrides.size}`);
    parts.push(' * ============================================================= */');
    parts.push('');
    if (rootLines.length) {
      parts.push('html:root {');
      parts.push(rootLines.join('\n'));
      parts.push('}');
      parts.push('');
    }
    if (bodyLines.length) {
      parts.push('html body {');
      parts.push(bodyLines.join('\n'));
      parts.push('}');
      parts.push('');
    }
    if (darkLines.length) {
      parts.push('html body[data-ds-dark-theme] {');
      parts.push(darkLines.join('\n'));
      parts.push('}');
      parts.push('');
    }
    if (!rootLines.length && !bodyLines.length && !darkLines.length) {
      parts.push('/* no token overrides */');
    }

    const directParts = [];
    for (const [element, edit] of state.directEdits.entries()) {
      if (!element || !element.isConnected) continue;
      const selector = edit.selector || generateElementSelector(element);
      const lines = [];
      if (edit.width) lines.push(`  width: ${edit.width};`);
      if (edit.height) lines.push(`  height: ${edit.height};`);
      if (!lines.length) continue;
      directParts.push(`/* direct edit: ${selector} */\n${selector} {\n${lines.join('\n')}\n}`);
    }
    if (directParts.length) {
      parts.push('/* direct edits */');
      parts.push(directParts.join('\n\n'));
      parts.push('');
    }

    const componentGroups = new Map();
    for (const override of state.componentOverrides.values()) {
      if (!override.selector || !override.property) continue;
      let lines = componentGroups.get(override.selector);
      if (!lines) {
        lines = [];
        componentGroups.set(override.selector, lines);
      }
      lines.push(`  ${override.property}: ${override.value}${override.important ? ' !important' : ''};`);
    }
    if (componentGroups.size) {
      parts.push('/* component property overrides */');
      for (const [selector, lines] of componentGroups) {
        parts.push(`${selector} {\n${lines.join('\n')}\n}`);
      }
      parts.push('');
    }

    return parts.join('\n');
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      textarea.remove();
      return Promise.resolve(ok);
    } catch (_) {
      return Promise.resolve(false);
    }
  }

  function exposeAPI() {
    window.__DSH_CSS_INSPECTOR__ = {
      version: VERSION,
      open() { setPanelOpen(true); },
      close() { setPanelOpen(false); },
      toggle() { toggleActive(); },
      active(value) { toggleActive(value); },
      refresh() { buildCatalog(); renderAll(); },
      select(selector) {
        const element = typeof selector === 'string' ? document.querySelector(selector) : selector;
        selectElement(element || null);
      },
      clearSelection() { selectElement(null); },
      toggleOutlines(force) { toggleOutlineAll(force); },
      toggleDirectEdit(force) { toggleDirectEdit(force); },
      export() { return generateStylusCSS(); },
      exportStylus,
      saveConfig() { saveCurrentConfig(); },
      applyConfig(id) { applyConfigById(id); },
      setDefaultConfig() { setDefaultConfig(); },
      applyDefaultConfig() { applyDefaultConfigOnBoot(); },
      deleteConfig() { deleteCurrentConfig(); },
      shareCode() { return encodeShareCode(buildExportData()); },
      importShareCode(code) { return importAliases(decodeShareCode(code)); },
      exportAliases,
      importAliases(data) { return importAliases(data); },
      syncAll(skipConfirm) { return syncAllOverrides(skipConfirm); },
      undo,
      redo,
      get state() {
        return {
          active: state.active,
          selected: state.selected ? describeElement(state.selected) : null,
          overrides: Array.from(state.overrides.values()).map((x) => ({ ...x })),
          groups: state.groups.map((g) => ({ id: g.id, label: g.label, tokenCount: g.tokens.size })),
          tokens: state.tokenMap.size,
          rules: state.rules.length,
          syncDir: state.syncDir,
          syncLive: state.syncLive,
          undo: state.undoStack.length,
          redo: state.redoStack.length,
          aliases: { ...state.aliases },
          groupAliases: { ...state.groupAliases },
          groupOrder: [...state.groupOrder],
          tokenOrder: JSON.parse(JSON.stringify(state.tokenOrder || {})),
          panelPosition: state.panelPosition ? { ...state.panelPosition } : null,
          configs: state.configs.map((config) => ({ id: config.id, name: config.name, createdAt: config.createdAt })),
          activeConfigId: state.activeConfigId,
          defaultConfigId: state.defaultConfigId,
          directEdits: Array.from(state.directEdits.values()).map((edit) => ({
            id: edit.id,
            selector: edit.selector,
            width: edit.width,
            height: edit.height,
          })),
          componentOverrides: Array.from(state.componentOverrides.values()).map((item) => ({ ...item })),
          favorites: Array.from(state.favorites),
          history: [...state.history],
          collectionFilter: state.collectionFilter,
          selectedTokens: Array.from(state.selectedTokens),
          selectedTokensAll: Array.from(state.selectedTokensAll),
          selectedTokensEffective: Array.from(state.selectedTokensEffective),
          selectedTokenRelation: state.selectedTokenRelation,
          refMode: state.refMode,
          selectedFilter: state.selectedFilter,
          outlineAll: state.outlineAll,
          directEdit: state.directEdit,
        };
      },
    };
  }
})();
