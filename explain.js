'use strict';

/* «Түсіндіріп бер» — an AI tutor that explains a mistake, with the student's own Gemini key (the same key the
   AI interview uses; it never leaves the browser except to Google). Without a key the button points to the
   interview page, where the key is set up. */
(() => {
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const KEY = 'sana-gemini-key';
  const API = 'https://generativelanguage.googleapis.com/v1beta/models/';
  const MODELS = ['gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.0-flash'];
  const key = () => { try { return sessionStorage.getItem(KEY) || localStorage.getItem(KEY) || ''; } catch { return ''; } };
  const cache = new Map();

  function prompt({question, options = [], chosen, correct, explanation, context}) {
    const lang = {kk: 'Kazakh', ru: 'Russian', en: 'English'}[window.SANA_I18N?.lang || 'kk'];
    return [
      `You are a patient history tutor on SANA History, an atlas of Kazakhstan's history for school students aged 12–17 preparing for lessons and the UNT exam.`,
      `A student answered a multiple-choice question wrongly. Reply in ${lang}, in 4–6 short sentences a student understands:`,
      `1) what the student's answer actually refers to and why it does not fit this question; 2) why the correct answer is right; 3) one short memory tip (an association, a date link or a cause-and-effect chain).`,
      'Use only well-established facts from the school curriculum and the notes below. If you are not sure about a detail, leave it out. No markdown headings, no lists longer than three items.',
      `Question: ${question}`,
      options.length ? `Options: ${options.join(' | ')}` : '',
      chosen ? `Student's answer: ${chosen}` : '',
      `Correct answer: ${correct}`,
      explanation ? `Teacher's note: ${explanation}` : '',
      context ? `Source note: ${context}` : ''
    ].filter(Boolean).join('\n');
  }

  async function ask(payload, signal) {
    const k = key();
    if (!k) throw Object.assign(new Error('no key'), {code: 'no_key'});
    const id = JSON.stringify([window.SANA_I18N?.lang, payload.question, payload.chosen]);
    if (cache.has(id)) return cache.get(id);
    const body = JSON.stringify({contents: [{role: 'user', parts: [{text: prompt(payload)}]}], generationConfig: {temperature: 0.4, maxOutputTokens: 1024}});
    let code = 'provider_unavailable';
    for (const model of MODELS) {
      let response;
      try { response = await fetch(`${API}${model}:generateContent`, {method: 'POST', signal, credentials: 'omit', headers: {'Content-Type': 'application/json', 'x-goog-api-key': k}, body}); }
      catch (error) { if (signal?.aborted) throw error; throw Object.assign(new Error('network'), {code: 'network'}); }
      let data = null; try { data = await response.json(); } catch {}
      if (response.status === 404) continue;
      if (!response.ok) {
        const text = JSON.stringify(data || '');
        code = /API_KEY|API key not valid/i.test(text) || response.status === 401 ? 'invalid_key' : response.status === 429 ? 'rate_limited' : 'provider_unavailable';
        throw Object.assign(new Error('gemini'), {code});
      }
      const answer = (data?.candidates?.[0]?.content?.parts || []).map(part => part.text || '').join('').trim();
      if (!answer) throw Object.assign(new Error('empty'), {code: 'empty'});
      cache.set(id, answer);
      return answer;
    }
    throw Object.assign(new Error('gemini'), {code});
  }

  const errorText = code => ({
    no_key: pick('ЖИ түсіндіруі үшін Gemini кілті керек.', 'Для объяснения от ИИ нужен ключ Gemini.', 'The AI explanation needs a Gemini key.'),
    invalid_key: pick('Gemini кілті жарамсыз. Оны «Сұхбат» бөлімінде тексер.', 'Ключ Gemini не подходит. Проверь его в разделе «Интервью».', 'The Gemini key is not valid. Check it on the Interview page.'),
    rate_limited: pick('Сұрау көп болды. Бір минуттан кейін қайталап көр.', 'Слишком много запросов. Попробуй через минуту.', 'Too many requests. Try again in a minute.'),
    network: pick('Интернет байланысын тексер.', 'Проверь подключение к интернету.', 'Check your internet connection.')
  })[code] || pick('ЖИ қазір жауап бере алмады. Кейінірек қайталап көр.', 'ИИ сейчас не ответил. Попробуй позже.', 'The AI could not answer right now. Try again later.');

  /* A button that turns into the AI explanation. `payload` is a function so texts follow the current language. */
  const registry = new Map();
  function button(payload) {
    const id = 'ai-' + Math.random().toString(36).slice(2, 9);
    registry.set(id, payload);
    if (registry.size > 200) registry.delete(registry.keys().next().value);
    return `<div class="ai-explain" data-ai="${id}" data-i18n-skip><button type="button" class="outline-btn ai-btn">✦ ${pick('ЖИ-мен толық түсіндіру', 'Объяснить подробнее с ИИ', 'Explain in detail with AI')}</button><p class="ai-out" hidden></p></div>`;
  }
  document.addEventListener('click', async e => {
    const btn = e.target.closest?.('.ai-btn');
    const host = btn?.closest('[data-ai]');
    const payload = host && registry.get(host.dataset.ai);
    if (!payload) return;
    const out = host.querySelector('.ai-out');
    btn.disabled = true;
    out.hidden = false; out.className = 'ai-out loading'; out.textContent = pick('ЖИ ойланып жатыр…', 'ИИ думает…', 'The AI is thinking…');
    try {
      const text = await ask(payload());
      out.className = 'ai-out'; out.innerHTML = esc(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n+/g, '<br>');
    } catch (error) {
      out.className = 'ai-out error';
      out.innerHTML = esc(errorText(error.code)) + (error.code === 'no_key' || error.code === 'invalid_key' ? ` <a href="#ask">${pick('Кілтті қосу', 'Подключить ключ', 'Add a key')}</a>` : '');
      btn.disabled = false;
    }
  });

  window.SANA_EXPLAIN = {ask, button, hasKey: () => !!key()};
})();
