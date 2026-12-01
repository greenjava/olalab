// Popup: quick actions on the current selection or pasted text.
(() => {
  'use strict';

  const api = globalThis.browser || globalThis.chrome;
  const OLALAB = globalThis.OLALAB || { ACTIONS: {}, SELECTION_ACTIONS: [] };
  const I18N = globalThis.OLALAB_I18N || { t: (key) => key, locale: 'en' };
  const t = (key, substitutions) => I18N.t(key, substitutions);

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
  }

  const $ = (selector) => document.querySelector(selector);
  const previewEl = $('#selection-preview');
  const countEl = $('#selection-count');
  const noticeEl = $('#notice');
  const textArea = $('#text');
  const pageButton = $('#page-action');

  let tabId = null;
  let selectionText = '';
  let canInject = false;
  let selectionButtons = [];
  let textButtons = [];

  function showNotice(message, isError) {
    noticeEl.textContent = message;
    noticeEl.hidden = false;
    noticeEl.className = 'notice' + (isError ? ' error' : '');
  }

  function makeButton(action, primary) {
    const meta = OLALAB.ACTIONS[action] || { labelKey: action };
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = t(meta.labelKey) || action;
    button.title = t(meta.hintKey || meta.labelKey);
    if (primary) button.className = 'primary';
    button.addEventListener('click', () => {
      dispatch(action, button.dataset.origin === 'text' ? textArea.value.trim() : '');
    });
    return button;
  }

  function buildActions() {
    const selectionBox = $('#selection-actions');
    const textBox = $('#text-actions');
    selectionBox.textContent = '';
    textBox.textContent = '';

    selectionButtons = (OLALAB.SELECTION_ACTIONS || []).map((action, index) => {
      const button = makeButton(action, index === 0);
      button.disabled = !canInject || !selectionText;
      selectionBox.appendChild(button);
      return button;
    });

    textButtons = (OLALAB.SELECTION_ACTIONS || []).map((action, index) => {
      const button = makeButton(action, false);
      button.dataset.origin = 'text';
      button.disabled = !canInject || !textArea.value.trim();
      textBox.appendChild(button);
      return button;
    });

    pageButton.disabled = !canInject;
  }

  function setSelection(text) {
    selectionText = text || '';
    const clean = selectionText.replace(/\s+/g, ' ').trim();
    if (clean) {
      previewEl.textContent = clean.length > 260 ? clean.slice(0, 260) + '…' : clean;
      previewEl.classList.add('has-text');
      countEl.textContent = t('popup_chars', [String(selectionText.length)]);
    } else {
      previewEl.textContent = t('popup_no_selection');
      previewEl.classList.remove('has-text');
      countEl.textContent = '';
    }
  }

  async function dispatch(action, text) {
    if (!canInject || tabId == null) {
      showNotice(t('popup_error_blocked'), true);
      return;
    }
    try {
      await api.tabs.sendMessage(tabId, {
        type: 'olalab:run',
        action,
        text: text || undefined,
      });
      window.close();
    } catch (error) {
      showNotice(
        t('popup_error_action', [
          (error && error.message) || t('popup_error_connection_refused'),
        ]),
        true
      );
    }
  }

  function updateTextButtons() {
    const ready = canInject && !!textArea.value.trim();
    for (const button of textButtons) button.disabled = !ready;
  }

  textArea.addEventListener('input', updateTextButtons);

  pageButton.addEventListener('click', () => dispatch('summarize_page', ''));

  $('#options').addEventListener('click', () => {
    api.runtime.openOptionsPage();
    window.close();
  });

  (async () => {
    localize(document);
    document.documentElement.lang = I18N.locale;

    try {
      const settings = await api.runtime.sendMessage({ type: 'olalab:get-settings' });
      if (settings) {
        const model = (settings.models && settings.models.chat) || 'Olala-v1.0-mini-7A1B';
        $('#provider').textContent = settings.token
          ? 'OVHcloud · ' + model
          : t('popup_no_token');
      }
    } catch {
      /* popup still works */
    }

    try {
      const tabs = await api.tabs.query({ active: true, currentWindow: true });
      const tab = tabs && tabs[0];
      tabId = tab ? tab.id : null;
    } catch {
      tabId = null;
    }

    if (tabId == null) {
      canInject = false;
      showNotice(t('popup_error_no_tab'), true);
    } else {
      try {
        const selection = await api.tabs.sendMessage(tabId, { type: 'olalab:get-selection' });
        canInject = true;
        setSelection(selection && selection.text ? selection.text : '');
      } catch {
        canInject = false;
        showNotice(
          t('popup_error_no_injection'),
          true
        );
        setSelection('');
      }
    }

    buildActions();
    updateTextButtons();
  })();
})();
