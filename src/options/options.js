// Options page: OVHcloud token, fixed Olala models, behaviour.
(() => {
  'use strict';

  const api = globalThis.browser || globalThis.chrome;
  const OLALAB = globalThis.OLALAB || { ACTIONS: {}, SELECTION_ACTIONS: [] };
  const I18N = globalThis.OLALAB_I18N || { t: (key) => key, locale: 'en' };
  const t = (key, substitutions) => I18N.t(key, substitutions);

  const DEFAULT_MODELS = {
    translate: 'Olala-v1.0-translate',
    summarize: 'Olala-v1.0-summarise',
    chat: 'Olala-v1.0-mini-7A1B',
  };

  const $ = (selector) => document.querySelector(selector);
  const send = (message) => api.runtime.sendMessage(message);

  const state = {
    token: '',
    models: { ...DEFAULT_MODELS },
    language: { translateTarget: 'auto', output: 'fr' },
    rephrase: { tone: 'neutre' },
    summary: { length: 'moyen' },
    limits: { maxSelectionChars: 20000, maxPageChars: 120000 },
    ui: {
      toolbar: true,
      autoReplace: false,
      directMode: false,
      context: false,
      markdown: true,
      actions: [],
    },
    siteRules: { disabled: [], targets: {} },
  };

  // ------------------------------------------------------------------ helpers

  /** Translate every [data-i18n*] node. */
  function localize(root) {
    for (const element of root.querySelectorAll('[data-i18n]')) {
      element.textContent = t(element.getAttribute('data-i18n'));
    }
    for (const element of root.querySelectorAll('[data-i18n-placeholder]')) {
      element.setAttribute('placeholder', t(element.getAttribute('data-i18n-placeholder')));
    }
    for (const element of root.querySelectorAll('[data-i18n-title]')) {
      element.setAttribute('title', t(element.getAttribute('data-i18n-title')));
    }
    for (const element of root.querySelectorAll('[data-i18n-aria-label]')) {
      element.setAttribute('aria-label', t(element.getAttribute('data-i18n-aria-label')));
    }
  }

  function setStatus(text, kind) {
    const element = $('#status');
    element.textContent = text || '';
    element.className = 'status' + (kind ? ' ' + kind : '');
  }

  function setTokenStatus(text, kind) {
    const element = $('#token-status');
    element.textContent = text || '';
    element.className = 'hint' + (kind ? ' ' + kind : '');
  }

  function normalizeHost(value) {
    let host = String(value || '').trim().toLowerCase();
    host = host.split('#')[0].trim();
    return host.replace(/^https?:\/\//, '').split('/')[0].replace(/:\d+$/, '');
  }

  function parseDomainLines(text) {
    return [...new Set(String(text || '').split('\n').map(normalizeHost).filter(Boolean))];
  }

  function parseTargetLines(text) {
    const targets = {};
    for (const line of String(text || '').split('\n')) {
      const match = line.trim().match(/^([^\s=:]+)\s*(?:=|:|\s)\s*(fr|en)$/i);
      if (!match) continue;
      const host = normalizeHost(match[1]);
      if (host) targets[host] = match[2].toLowerCase();
    }
    return targets;
  }

  // -------------------------------------------------------------- form state

  function renderActions(selected) {
    const chosen = new Set(Array.isArray(selected) ? selected : OLALAB.SELECTION_ACTIONS);
    const box = $('#actions');
    box.textContent = '';

    for (const id of OLALAB.SELECTION_ACTIONS || []) {
      const meta = OLALAB.ACTIONS[id];
      if (!meta) continue;

      const label = document.createElement('label');
      label.className = 'check';

      const input = document.createElement('input');
      input.type = 'checkbox';
      input.value = id;
      input.checked = chosen.has(id);
      input.dataset.action = id;

      const span = document.createElement('span');
      span.textContent = t(meta.labelKey);

      label.append(input, span);
      box.appendChild(label);
    }
  }

  function fillStaticForm() {
    $('#token').value = state.token || '';
    $('#modelTranslate').value = state.models.translate || '';
    $('#modelSummarize').value = state.models.summarize || '';
    $('#modelChat').value = state.models.chat || '';
    $('#translateTarget').value = state.language.translateTarget || 'auto';
    $('#output').value = state.language.output || 'fr';
    $('#tone').value = state.rephrase.tone || 'neutre';
    $('#length').value = state.summary.length || 'moyen';
    $('#maxSelectionChars').value = state.limits.maxSelectionChars || 20000;
    $('#maxPageChars').value = state.limits.maxPageChars || 120000;
    $('#toolbar').checked = state.ui.toolbar !== false;
    $('#autoReplace').checked = !!state.ui.autoReplace;
    $('#directMode').checked = !!state.ui.directMode;
    $('#context').checked = !!state.ui.context;
    $('#markdown').checked = state.ui.markdown !== false;
    $('#sitesDisabled').value = (state.siteRules.disabled || []).join('\n');
    $('#sitesTargets').value = Object.entries(state.siteRules.targets || {})
      .map(([host, target]) => host + ' = ' + target)
      .join('\n');
    renderActions(state.ui.actions);
  }

  function collectStatic() {
    const actions = Array.from($('#actions').querySelectorAll('input[type="checkbox"]'))
      .filter((input) => input.checked)
      .map((input) => input.value);

    state.token = $('#token').value.trim();
    state.models = {
      translate: $('#modelTranslate').value.trim() || DEFAULT_MODELS.translate,
      summarize: $('#modelSummarize').value.trim() || DEFAULT_MODELS.summarize,
      chat: $('#modelChat').value.trim() || DEFAULT_MODELS.chat,
    };
    state.language = {
      translateTarget: $('#translateTarget').value,
      output: $('#output').value,
    };
    state.rephrase = { tone: $('#tone').value };
    state.summary = { length: $('#length').value };
    state.limits = {
      ...state.limits,
      maxSelectionChars: Number($('#maxSelectionChars').value) || 20000,
      maxPageChars: Number($('#maxPageChars').value) || 120000,
    };
    state.ui = {
      ...state.ui,
      toolbar: $('#toolbar').checked,
      autoReplace: $('#autoReplace').checked,
      directMode: $('#directMode').checked,
      context: $('#context').checked,
      markdown: $('#markdown').checked,
      actions: actions.length ? actions : OLALAB.SELECTION_ACTIONS,
    };
    state.siteRules = {
      disabled: parseDomainLines($('#sitesDisabled').value),
      targets: parseTargetLines($('#sitesTargets').value),
    };
  }

  function serialize() {
    return {
      token: state.token,
      models: state.models,
      language: state.language,
      rephrase: state.rephrase,
      summary: state.summary,
      limits: state.limits,
      ui: state.ui,
      siteRules: state.siteRules,
    };
  }

  function load(settings) {
    state.token = String((settings && settings.token) || '');
    state.models = { ...DEFAULT_MODELS, ...((settings && settings.models) || {}) };
    state.language = { ...state.language, ...((settings && settings.language) || {}) };
    state.rephrase = { ...state.rephrase, ...((settings && settings.rephrase) || {}) };
    state.summary = { ...state.summary, ...((settings && settings.summary) || {}) };
    state.limits = { ...state.limits, ...((settings && settings.limits) || {}) };
    state.ui = { ...state.ui, ...((settings && settings.ui) || {}) };
    state.siteRules = {
      disabled:
        settings && settings.siteRules && Array.isArray(settings.siteRules.disabled)
          ? settings.siteRules.disabled
          : [],
      targets:
        settings &&
        settings.siteRules &&
        settings.siteRules.targets &&
        typeof settings.siteRules.targets === 'object'
          ? settings.siteRules.targets
          : {},
    };

    fillStaticForm();
  }

  // ----------------------------------------------------------------- actions

  async function testToken() {
    collectStatic();
    if (!state.token) {
      setTokenStatus(t('options_token_missing'), 'err');
      $('#token').focus();
      return;
    }

    setTokenStatus(t('options_token_testing'));
    try {
      const response = await send({
        type: 'olalab:test',
        token: state.token,
        models: state.models,
      });
      if (response && response.ok) {
        setTokenStatus(t('options_token_ok', [String(response.ms), response.text]), 'ok');
      } else {
        setTokenStatus(
          t('options_token_failed', [(response && response.error) || t('options_test_failed')]),
          'err'
        );
      }
    } catch (error) {
      setTokenStatus(
        t('options_token_failed', [(error && error.message) || String(error)]),
        'err'
      );
    }
  }

  async function save() {
    collectStatic();
    setStatus(t('options_saving'));

    let response;
    try {
      response = await send({ type: 'olalab:save-settings', settings: serialize() });
    } catch (error) {
      setStatus(t('options_save_error', [(error && error.message) || String(error)]), 'err');
      return;
    }

    if (!response || !response.ok) {
      setStatus(
        t('options_save_error', [(response && response.error) || t('options_save_failed')]),
        'err'
      );
      return;
    }

    load(response.settings);
    setStatus(t('options_saved'), 'ok');
  }

  async function reset() {
    if (!confirm(t('options_reset_confirm'))) return;
    setStatus(t('options_resetting'));

    const response = await send({ type: 'olalab:reset-settings' });
    if (response && response.ok) {
      load(response.settings);
      setStatus(t('options_reset_done'), 'ok');
    } else {
      setStatus(t('options_reset_failed'), 'err');
    }
  }

  async function refreshShortcutStatus() {
    const states = document.querySelectorAll('[data-shortcut]');
    if (!states.length || !api.commands || !api.commands.getAll) return;

    let commands = [];
    try {
      commands = await api.commands.getAll();
    } catch {
      return;
    }

    const shortcuts = {};
    for (const command of commands) shortcuts[command.name] = command.shortcut || '';

    for (const state of states) {
      const shortcut = shortcuts[state.getAttribute('data-shortcut')] || '';
      state.textContent = shortcut
        ? t('options_shortcut_assigned', [shortcut])
        : t('options_shortcut_unassigned');
      state.classList.toggle('warn', !shortcut);
    }
  }

  // ------------------------------------------------------------------ events

  $('#reveal-token').addEventListener('click', () => {
    const input = $('#token');
    const reveal = input.type === 'password';
    input.type = reveal ? 'text' : 'password';
    $('#reveal-token').textContent = reveal ? t('options_hide') : t('options_reveal');
  });

  $('#test-token').addEventListener('click', testToken);

  $('#reset-models').addEventListener('click', () => {
    $('#modelTranslate').value = DEFAULT_MODELS.translate;
    $('#modelSummarize').value = DEFAULT_MODELS.summarize;
    $('#modelChat').value = DEFAULT_MODELS.chat;
    setTokenStatus(t('options_models_reset_done'), 'ok');
  });

  const shortcutsUrl = navigator.userAgent.includes('Firefox')
    ? 'about:addons'
    : 'chrome://extensions/shortcuts';

  $('#copy-shortcuts-url').addEventListener('click', async () => {
    const status = $('#shortcuts-status');
    try {
      await navigator.clipboard.writeText(shortcutsUrl);
      status.textContent = t('options_copied', [shortcutsUrl]);
    } catch {
      status.textContent = t('options_address', [shortcutsUrl]);
    }
    setTimeout(() => {
      status.textContent = '';
    }, 3000);
  });

  window.addEventListener('focus', refreshShortcutStatus);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshShortcutStatus();
  });

  $('#save').addEventListener('click', save);
  $('#reset').addEventListener('click', reset);

  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      save();
    }
  });

  (async () => {
    localize(document);
    document.documentElement.lang = I18N.locale;
    $('#token-help').href = I18N.locale.startsWith('fr')
      ? 'https://www.ovhcloud.com/fr/public-cloud/ai-endpoints/'
      : 'https://www.ovhcloud.com/en/public-cloud/ai-endpoints/';

    const version = document.querySelector('.version');
    try {
      version.textContent = 'v' + api.runtime.getManifest().version;
    } catch {
      /* ignore */
    }

    try {
      const settings = await send({ type: 'olalab:get-settings' });
      if (settings) load(settings);
      refreshShortcutStatus();
    } catch (error) {
      setStatus(t('options_load_failed', [(error && error.message) || String(error)]), 'err');
    }
  })();
})();
