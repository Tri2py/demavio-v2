'use strict';
const $ = (selector, root = document) => root.querySelector(selector);
// Inline disclosure keeps normal document flow and a usable no-JavaScript menu.
const navigationToggle = $('.nav-toggle');
const primaryNavigation = $('#primary-navigation');
if (navigationToggle && primaryNavigation) {
  const mobileNavigation = window.matchMedia('(max-width:900px)');
  function setNavigation(open, restoreFocus = false) {
    navigationToggle.setAttribute('aria-expanded', String(open));
    primaryNavigation.hidden = mobileNavigation.matches && !open;
    navigationToggle.querySelector('span').textContent = open ? 'إغلاق القائمة' : 'القائمة';
    if (restoreFocus) navigationToggle.focus();
  }
  function syncNavigation() {
    navigationToggle.hidden = !mobileNavigation.matches;
    document.documentElement.classList.toggle('mobile-nav-ready', mobileNavigation.matches);
    setNavigation(false);
  }
  navigationToggle.addEventListener('click', () => setNavigation(navigationToggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobileNavigation.matches && navigationToggle.getAttribute('aria-expanded') === 'true') {
      setNavigation(false, true);
    }
  });
  mobileNavigation.addEventListener('change', syncNavigation);
  document.addEventListener('pointerdown', event => {
    if (mobileNavigation.matches && !event.target.closest('.demavio-header')) setNavigation(false);
  });
  primaryNavigation.addEventListener('keydown', event => {
    if (event.key !== 'Tab' || !mobileNavigation.matches) return;
    setTimeout(() => {
      if (!primaryNavigation.contains(document.activeElement) && document.activeElement !== navigationToggle) setNavigation(false);
    }, 0);
  });
  syncNavigation();
}
const csrf = () => $('input[name="csrfmiddlewaretoken"]')?.value || document.cookie.split('; ').find(v => v.startsWith('csrftoken='))?.split('=')[1] || '';
async function postJSON(url, payload, timeout = 10000) {
  if (!navigator.onLine) throw new Error('لا يوجد اتصال. لم نؤكد حفظ الطلب. احتفظ بالبيانات وأعد المحاولة بعد عودة الشبكة.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  const finishLoading = window.demavioLoading?.begin() || (() => {});
  try {
    const response = await fetch(url, {method: 'POST', headers: {'Content-Type': 'application/json', 'X-CSRFToken': csrf()}, body: JSON.stringify(payload), signal: controller.signal, credentials: 'same-origin'});
    const data = await response.json();
    if (!response.ok) {
      const details = Object.values(data.error?.fields || {}).join(' ');
      const error = new Error((data.error?.message || 'تعذر إتمام العملية.') + (details ? ' ' + details : ''));
      error.code = data.error?.code;
      error.operation = data.operation_id;
      error.fields = data.error?.fields || {};
      throw error;
    }
    return data;
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('انتهت مهلة الرد. قد يكون الحفظ تم؛ أعد المحاولة بنفس البيانات للحصول على المرجع نفسه.');
    if (error instanceof TypeError) throw new Error('تعذر الوصول للخادم. لم نؤكد الحفظ. أعد المحاولة بنفس الطلب.');
    throw error;
  } finally { clearTimeout(timer); finishLoading(); }
}
function showError(element, error) {
  element.textContent = error.message + (error.operation ? ` معرف العملية: ${error.operation}` : '');
  if (error.fields && element.id === 'form-error') {
    const links = document.createElement('ul');
    Object.entries(error.fields).forEach(([field, text]) => {
      if (!/^[a-z_]+$/.test(field)) return;
      const input = document.getElementById(field);
      if (!input || !input.closest('#contact-form')) return;
      const id = field + '-error';
      let inline = document.getElementById(id);
      if (!inline) { inline = document.createElement('p'); inline.id = id; inline.className = 'field-error'; input.after(inline); }
      inline.textContent = text;
      input.setAttribute('aria-invalid', 'true');
      if (!input.hasAttribute('data-original-description')) input.dataset.originalDescription = input.getAttribute('aria-describedby') || '';
      input.setAttribute('aria-describedby', [input.dataset.originalDescription,id].filter(Boolean).join(' '));
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = '#' + field;
      link.textContent = (document.querySelector(`label[for="${field}"]`)?.textContent || field) + ': ' + text;
      link.addEventListener('click', event => { event.preventDefault(); input.focus(); });
      item.append(link); links.append(item);
    });
    if (links.children.length) element.append(links);
  }
  element.hidden = false;
  element.setAttribute('tabindex', '-1');
  element.focus();
}
const contactForm = $('#contact-form');
if (contactForm) {
  // Progressive enhancement provides Arabic field errors; native HTML remains the no-JS fallback.
  contactForm.noValidate = true;
  let reviewed = !$('#review-panel').hidden;
  let submitting = false;
  let saved = false;
  const errorPanel = $('#form-error');
  const fields = $('#form-fields');
  const reviewPanel = $('#review-panel');
  function progress(stage) {
    const ids = ['prepare','review','saved'];
    ids.forEach((id,index) => { const step = $('#step-' + id); step.removeAttribute('aria-current'); step.classList.toggle('complete',index < ids.indexOf(stage)); if(id === stage) step.setAttribute('aria-current','step'); });
  }
  function clearFieldErrors() {
    contactForm.querySelectorAll('.field-error').forEach(node => node.remove());
    contactForm.querySelectorAll('[aria-invalid]').forEach(input => { input.removeAttribute('aria-invalid'); const original = input.dataset.originalDescription || ''; if(original) input.setAttribute('aria-describedby',original); else input.removeAttribute('aria-describedby'); });
  }
  function contactError(error) {
    if (Object.keys(error.fields || {}).some(key => document.getElementById(key))) {
      reviewed = false; fields.hidden = false; reviewPanel.hidden = true;
      $('#review-button').hidden = false; $('#consent').required = false; $('#consent').checked = false; progress('prepare');
    }
    showError(errorPanel,error);
  }
  const getPayload = () => {
    const fd = new FormData(contactForm);
    const data = Object.fromEntries(['idempotency_key','kind','source','name','email','phone','business','problem','summary','budget','timing'].map(k => [k, String(fd.get(k) || '').trim()]));
    data.project_ids = fd.getAll('project_ids').map(Number);
    data.consent = $('#consent').checked;
    data.reviewed = reviewed;
    data.conversation_id = fd.get('conversation_id') || null;
    data.conversation_token = fd.get('conversation_token') || '';
    return data;
  };
  function requiredContext() {
    const isNew = $('#kind').value === 'new_solution';
    $('#business').required = isNew;
    $('#problem').required = isNew;
  }
  $('#kind').addEventListener('change', requiredContext);
  requiredContext();
  if (reviewed) fields.hidden = true;
  $('#edit-request').addEventListener('click', event => {
    event.preventDefault();
    if (submitting || saved) return;
    reviewed = false;
    progress('prepare');
    reviewPanel.hidden = true;
    fields.hidden = false;
    $('#review-button').hidden = false;
    $('#consent').required = false;
    $('#consent').checked = false;
    $('#summary').focus();
  });
  contactForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (submitting || saved) return;
    errorPanel.hidden = true;
    clearFieldErrors();
    const data = getPayload();
    const invalid = {};
    if(data.name.length < 2) invalid.name = 'أدخل اسمًا من حرفين على الأقل.';
    if(data.summary.length < 5) invalid.summary = 'اكتب ملخصًا واضحًا من خمسة أحرف على الأقل.';
    if(data.email && $('#email').validity.typeMismatch) invalid.email = 'أدخل بريدًا إلكترونيًا صالحًا، مثل name@example.com.';
    const normalizedPhone = data.phone.replace(/[٠-٩]/g,char=>'٠١٢٣٤٥٦٧٨٩'.indexOf(char)).replace(/[\s()\-]/g,'');
    if(data.phone && !/^\+?[0-9]{8,15}$/.test(normalizedPhone)) invalid.phone = 'استخدم رقم هاتف من 8 إلى 15 رقمًا.';
    if(data.kind === 'new_solution' && !data.business) invalid.business = 'حدد نشاطك ليفهم الفريق سياق الحل الجديد.';
    if(data.kind === 'new_solution' && !data.problem) invalid.problem = 'صف المشكلة التي تريد معالجتها.';
    if(Object.keys(invalid).length) { const error = new Error('راجع الحقول التالية قبل متابعة الطلب.'); error.fields = invalid; contactError(error); return; }
    if (!data.email && !data.phone) { const error = new Error('أدخل بريدًا إلكترونيًا أو رقم هاتف.'); error.fields = {email:'أدخل بريدًا صالحًا أو استخدم رقم الهاتف.',phone:'أدخل رقمًا قابلًا للتواصل أو استخدم البريد.'}; contactError(error); return; }
    if (['purchase','customization'].includes(data.kind) && !data.project_ids.length) { const error = new Error('اختر مشروعًا من الكتالوج أو غيّر نوع الطلب إلى استفسار عام.'); error.fields = {kind:'اختر استفسارًا عامًا أو حلًا جديدًا، أو انتقل إلى مشروع أولًا.'}; contactError(error); return; }
    if (!reviewed) {
      $('#review-text').textContent = data.summary;
      $('#review-name').textContent = data.name;
      $('#review-contact').textContent = [data.email, data.phone].filter(Boolean).join(' / ');
      $('#review-kind').textContent = $('#kind').selectedOptions[0].textContent;
      for (const key of ['business', 'problem', 'budget', 'timing']) {
        $('#review-' + key).textContent = data[key] || 'لم يُحدد';
      }
      reviewed = true;
      progress('review');
      reviewPanel.hidden = false;
      fields.hidden = true;
      $('#review-button').hidden = true;
      $('#consent').required = true;
      $('#consent').focus();
      return;
    }
    if (!data.consent) { showError(errorPanel, new Error('الموافقة مطلوبة قبل الحفظ.')); return; }
    submitting = true;
    const buttons = contactForm.querySelectorAll('button');
    buttons.forEach(b => b.disabled = true);
    contactForm.setAttribute('aria-busy', 'true');
    $('#submit-status').textContent = 'جارٍ تأكيد حفظ الطلب…';
    try {
      const response = await postJSON('/api/v1/enquiries/', {...data, reviewed: true});
      if (response.persisted !== true || !response.reference) throw new Error('لم يؤكد الخادم حفظ الطلب. أعد المحاولة.');
      saved = true;
      progress('saved');
      reviewPanel.hidden = true;
      $('#submit-status').textContent = '';
      $('#saved-reference').textContent = response.reference;
      $('#saved-panel').hidden = false;
      $('#saved-panel').focus();
    } catch (error) { $('#submit-status').textContent = ''; contactError(error); }
    finally { submitting = false; contactForm.removeAttribute('aria-busy'); if (!saved) buttons.forEach(b => b.disabled = false); }
  });
}
const share = $('[data-share]');
share?.addEventListener('click', async () => {
  const url = location.origin + location.pathname;
  try {
    if (navigator.share) await navigator.share({title: document.title, url});
    else { await navigator.clipboard.writeText(url); $('#share-status').textContent = 'نُسخ الرابط العام للمشروع.'; }
  } catch { $('#share-status').textContent = 'يمكنك نسخ الرابط من شريط العنوان.'; }
});
const whatsapp = $('[data-whatsapp]');
whatsapp?.addEventListener('click', async () => {
  // Open an empty tab synchronously to preserve browser popup activation. No success inference.
  const tab = window.open('about:blank', '_blank');
  if (tab) tab.opener = null;
  whatsapp.disabled = true;
  try {
    const data = await postJSON('/api/v1/whatsapp/open/', {project_id: whatsapp.dataset.project ? Number(whatsapp.dataset.project) : null, summary: $('#whatsapp-summary').value});
    if (tab) tab.location.href = data.url;
    else { const link = document.createElement('a'); link.href = data.url; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = 'افتح رابط واتساب'; $('#whatsapp-status').replaceChildren(link); }
    if (tab) $('#whatsapp-status').textContent = 'فُتحت قناة واتساب فقط. لم يُحفظ طلب ولم نتحقق من إرسال الرسالة.';
  } catch (error) { tab?.close(); $('#whatsapp-status').textContent = error.message; }
  finally { whatsapp.disabled = false; }
});
const assistantStart = $('#assistant-start');
if (assistantStart) {
  let conversation = null;
  let requirements = null;
  let lastResult = null;
  let busy = false;
  const status = $('#assistant-status');
  const errorPanel = $('#assistant-error');
  function message(text, role = 'assistant') {
    const node = document.createElement('div');
    node.className = 'chat-message ' + role;
    node.textContent = text;
    $('#chat').append(node);
  }
  function setBusy(value) {
    busy = value;
    $('#assistant-app').setAttribute('aria-busy', String(value));
    document.querySelectorAll('#assistant-app button, #handoff-button').forEach(b => b.disabled = value);
    status.textContent = value ? 'جارٍ البحث في المشاريع المنشورة وتحديث الملخص…' : '';
  }
  function fillRequirements(req) {
    requirements = req;
    for (const key of ['business','problem','workflow','users','integrations','budget','timing']) $(`[name="${key}"]`, $('#requirements-form')).value = req[key] || '';
    $('#req-platform').value = req.platforms.length > 1 ? 'both' : (req.platforms[0] || '');
    $('#req-offline').value = req.offline === null ? '' : (req.offline ? 'yes' : 'no');
  }
  function node(tag, text, className = '') { const n = document.createElement(tag); n.textContent = text; n.className = className; return n; }
  function renderResult(result) {
    lastResult = result;
    fillRequirements(result.requirements);
    message(result.questions.join('\n') || result.next_action);
    const skipActions = $('#skip-questions'); skipActions.replaceChildren();
    const fieldLabels = {offline:'العمل دون اتصال',users:'المستخدمين',platforms:'الأجهزة',workflow:'الطريقة الحالية',integrations:'التكاملات',timing:'الموعد'};
    (result.question_fields || []).forEach(field => {
      if (!fieldLabels[field]) return;
      const skip = node('button', 'تخطّ سؤال ' + fieldLabels[field], 'button secondary small');
      skip.type = 'button';
      skip.addEventListener('click', () => update('', {...requirements, skipped_fields:[...new Set([...(requirements.skipped_fields || []),field])]}));
      skipActions.append(skip);
    });
    const titles = {match:'مشاريع مطابقة للحقول المعروفة', customization:'خيارات تحتاج تخصيصًا أو مراجعة', new_solution:'حل جديد مقترح لمراجعة الفريق', advice:'خطوات عملية قد تكفي دون تطبيق', clarification:'نحتاج توضيحًا بسيطًا'};
    $('#outcome-title').textContent = titles[result.outcome];
    $('#assistant-results').hidden = false;
    $('#show-results').hidden = false;
    $('#assistant-summary').value = result.summary;
    const list = $('#recommendations'); list.replaceChildren();
    if (result.comparison) list.append(node('p', result.comparison, 'recommendation-comparison'));
    result.recommendations.forEach((rec, index) => {
      const card = node('article', '', 'info-panel');
      card.append(node('h3', rec.name), node('p', rec.kind === 'match' ? 'مطابقة للحقول المعروفة؛ راجع القيود.' : 'مشروع أساس مع عمل جديد مقترح.'), node('p', rec.reason, 'small-text'));
      card.append(node('h3', 'الموجود فعلًا'));
      const actual = document.createElement('ul'); rec.implemented_features.forEach(f => actual.append(node('li', f))); card.append(actual);
      if (rec.proposed_work.length) { card.append(node('h3','ما يحتاج مراجعة أو تطويرًا')); const gaps = document.createElement('ul'); rec.proposed_work.forEach(g => gaps.append(node('li',g))); card.append(gaps); }
      card.append(node('p', 'القيود: ' + (rec.limitations || 'غير محددة'), 'small-text'), node('p', 'الإتاحة: ' + rec.availability, 'badge'));
      (rec.review_notes || []).forEach(text => card.append(node('p', text, 'notice')));
      if (rec.demo_url) {
        const demo = node('a', 'التجربة: ' + rec.demo_label, 'button secondary small');
        demo.href = rec.demo_url; card.append(demo);
      }
      const choice = node('label', '', 'check');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox'; checkbox.name = 'recommended-project'; checkbox.value = rec.project_id;
      checkbox.checked = index === 0;
      choice.append(checkbox, document.createTextNode('أدرج هذا المشروع في طلب التواصل'));
      card.append(choice);
      const link = node('a', 'راجع تفاصيل المشروع', 'text-link'); link.href = rec.url; card.append(link); list.append(card);
    });
    const advice = $('#practical-advice'); advice.replaceChildren();
    result.advice.forEach(text => advice.append(node('p', text)));
    if (result.outcome === 'new_solution') advice.append(node('p','لم نجد مطابقة موثقة. هذا اقتراح يحتاج مراجعة الفريق، ولا يمثل وعدًا ببناء حل أو تحديد سعر.'));
    if (result.proposal) {
      const proposal = node('section', '', 'info-panel');
      proposal.append(node('h3', 'تصور أولي للحل المقترح'), node('p', result.proposal.description));
      const features = document.createElement('ul');
      result.proposal.proposed_features.forEach(text => features.append(node('li', text)));
      proposal.append(features, node('h3', 'أسئلة لمراجعة الفريق'));
      const questions = document.createElement('ul');
      result.proposal.open_questions.forEach(text => questions.append(node('li', text)));
      proposal.append(questions, node('p', result.proposal.disclaimer, 'notice')); advice.append(proposal);
    }
    if (result.provider_status === 'unavailable') message('مزوّد الذكاء الاصطناعي غير متاح أو غير مهيأ. النتيجة الحالية بحث منظّم فقط.');
  }
  assistantStart.addEventListener('submit', async event => {
    event.preventDefault(); if (busy) return;
    setBusy(true); errorPanel.hidden = true;
    try {
      const result = await postJSON('/api/v1/assistant/start/', {consent:true,goal:$('input[name="goal"]:checked').value}, 8000);
      conversation = {conversation_id:result.conversation_id, token:result.token};
      requirements = {goal:$('input[name="goal"]:checked').value,business:null,problem:null,workflow:null,users:null,platforms:[],offline:null,integrations:null,budget:null,timing:null,feature_terms:[]};
      assistantStart.hidden = true; $('#message-form').hidden = false;
      message(result.message); $('#message').focus();
    } catch(error) { showError(errorPanel,error); }
    finally { setBusy(false); if (!conversation) $('#update-requirements').disabled = true; }
  });
  async function update(text, explicit = null) {
    if (!conversation || busy) return;
    errorPanel.hidden = true; setBusy(true);
    let updated = false;
    if (text) message(text,'visitor');
    try {
      const payload = {...conversation,message:text};
      if (explicit) payload.requirements = explicit;
      else if (!lastResult) payload.requirements = null;
      const data = await postJSON('/api/v1/assistant/message/', payload, 8000);
      renderResult(data.result); $('#message').value = '';
      updated = true;
    } catch(error) { showError(errorPanel,error); }
    finally { setBusy(false); if (updated) status.textContent = lastResult.recommendations.length ? `تم تحديث ${lastResult.recommendations.length} خيارات والملخص. يمكنك مراجعتها أدناه.` : 'تم تحديث النتيجة والملخص. راجع الخطوة المقترحة أدناه.'; }
  }
  $('#message-form').addEventListener('submit', event => { event.preventDefault(); const text = $('#message').value.trim(); if (text) update(text); });
  $('#requirements-form').addEventListener('submit', event => {
    event.preventDefault(); if (!conversation) return;
    const fd = new FormData(event.currentTarget); const req = {...requirements,feature_terms:[]};
    for (const key of ['business','problem','workflow','users','integrations','budget','timing']) req[key] = String(fd.get(key) || '').trim() || null;
    req.platforms = fd.get('platform') === 'both' ? ['web','mobile-web'] : (fd.get('platform') ? [fd.get('platform')] : []);
    req.offline = fd.get('offline') === '' ? null : fd.get('offline') === 'yes';
    update('',req);
  });
  $('#handoff-button').addEventListener('click', async () => {
    if (busy || !lastResult) return; setBusy(true);
    try {
      const selected = Array.from(document.querySelectorAll('input[name="recommended-project"]:checked'), input => Number(input.value));
      const data = await postJSON('/api/v1/assistant/handoff/', {...conversation, summary:$('#assistant-summary').value, project_ids:selected});
      location.href = data.url;
    } catch(error) { showError(errorPanel,error); setBusy(false); }
  });
}
document.querySelectorAll('img').forEach(image => image.addEventListener('error', () => { image.hidden = true; const fallback = image.closest('figure')?.querySelector('.image-fallback'); if (fallback) fallback.hidden = false; }));
$('#fixture-filter')?.addEventListener('input', event => {
  let visible = 0;
  document.querySelectorAll('#fixture-items li').forEach(item => { item.hidden = !item.textContent.includes(event.target.value); if (!item.hidden) visible++; });
  $('#fixture-empty').hidden = visible > 0;
});

// Featured projects are real published records; switching is always visitor initiated.
const featuredSwitcher = $('.featured-switcher');
if (featuredSwitcher) {
  const choices = Array.from(featuredSwitcher.querySelectorAll('button'));
  const stage = featuredSwitcher.closest('.featured-stage');
  const announcement = document.createElement('p');
  announcement.className = 'visually-hidden';
  announcement.setAttribute('role', 'status');
  stage.append(announcement);
  function chooseProject(button, direction = 1) {
    const changed = button.getAttribute('aria-pressed') !== 'true';
    choices.forEach(choice => {
      const selected = choice === button;
      choice.setAttribute('aria-pressed', String(selected));
      document.getElementById(choice.getAttribute('aria-controls')).hidden = !selected;
    });
    announcement.textContent = 'المشروع المعروض: ' + button.textContent.trim();
    if (changed) playMotion(document.getElementById(button.getAttribute('aria-controls')),
      [{opacity:.35, transform:`translateX(${direction * 32}px)`}, {opacity:1, transform:'translateX(0)'}], {duration:420});
  }
  function stepProject(direction) {
    const current = choices.findIndex(choice => choice.getAttribute('aria-pressed') === 'true');
    chooseProject(choices[(current + direction + choices.length) % choices.length], direction);
  }
  const controls = stage.querySelector('.preview-controls');
  if (controls) {
    controls.hidden = false;
    controls.querySelector('.preview-prev').addEventListener('click', () => stepProject(-1));
    controls.querySelector('.preview-next').addEventListener('click', () => stepProject(1));
  }
  let swipeStart = null;
  stage.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.pointerType !== 'mouse' && !event.target.closest('a,button,input,select,textarea')) {
      swipeStart = {x:event.clientX, y:event.clientY, id:event.pointerId};
      stage.setPointerCapture(event.pointerId);
    }
  });
  stage.addEventListener('pointerup', event => {
    if (!swipeStart || event.pointerId !== swipeStart.id) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) stepProject(dx > 0 ? 1 : -1);
  });
  stage.addEventListener('pointercancel', () => { swipeStart = null; });
  choices.forEach((button, index) => {
    button.addEventListener('click', () => chooseProject(button));
    button.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowLeft') next = (index + 1) % choices.length;
      else if (event.key === 'ArrowRight') next = (index - 1 + choices.length) % choices.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = choices.length - 1;
      else return;
      event.preventDefault(); choices[next].focus(); chooseProject(choices[next]);
    });
  });
  featuredSwitcher.hidden = false;
}

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const activeMotion = new Set();
function playMotion(element, frames, options = {}) {
  if (!element || motionPreference.matches || document.hidden || !element.animate) return;
  const animation = element.animate(frames, {duration:650, easing:'cubic-bezier(.2,.8,.2,1)', ...options});
  activeMotion.add(animation);
  animation.finished.then(() => activeMotion.delete(animation), () => activeMotion.delete(animation));
}
// One entrance, then motion follows visitor actions. No content is hidden awaiting JavaScript.
playMotion($('.showcase-copy'), [{opacity:.3, transform:'translateX(24px)'}, {opacity:1, transform:'translateX(0)'}]);
playMotion($('.featured-stage'), [{opacity:.3, transform:'translateY(28px) rotate(-2deg)'}, {opacity:1, transform:'translateY(0) rotate(0)'}], {duration:850});
if ('IntersectionObserver' in window) {
  const arrivals = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      playMotion(entry.target, [{opacity:.35, transform:'translateY(26px)'}, {opacity:1, transform:'translateY(0)'}]);
      arrivals.unobserve(entry.target);
    });
  }, {threshold:.1});
  document.querySelectorAll('.discovery-strip,.project-card,.guided-entry,.home-journey,.home-contact,.page-intro').forEach(element => arrivals.observe(element));
}
const featuredStage = $('.featured-stage');
let tiltFrame = null;
function resetTilt() {
  if (tiltFrame !== null) cancelAnimationFrame(tiltFrame);
  tiltFrame = null;
  if (featuredStage) featuredStage.style.transform = '';
}
featuredStage?.addEventListener('pointermove', event => {
  if (motionPreference.matches || !finePointer.matches || event.pointerType === 'touch') return;
  const bounds = featuredStage.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - .5;
  const y = (event.clientY - bounds.top) / bounds.height - .5;
  if (tiltFrame !== null) cancelAnimationFrame(tiltFrame);
  tiltFrame = requestAnimationFrame(() => {
    featuredStage.style.transform = `perspective(1100px) rotateX(${-y * 3}deg) rotateY(${x * 3}deg)`;
    tiltFrame = null;
  });
});
featuredStage?.addEventListener('pointerleave', resetTilt);
featuredStage?.addEventListener('focusin', resetTilt);
finePointer.addEventListener('change', resetTilt);
motionPreference.addEventListener('change', () => {
  if (motionPreference.matches) {
    activeMotion.forEach(animation => animation.cancel());
    resetTilt();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { activeMotion.forEach(animation => animation.cancel()); resetTilt(); }
});

// Event-driven lighting; no continuous animation loop and no touch interception.
const lightSurfaces = document.querySelectorAll('.project-card,.guided-entry,.hero-sculpture');
const resetLights = [];
lightSurfaces.forEach(surface => {
  let frame = null;
  function resetLight() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    ['--light-x','--light-y','--sculpture-x','--sculpture-y'].forEach(name => surface.style.removeProperty(name));
  }
  resetLights.push(resetLight);
  surface.addEventListener('pointermove', event => {
    if (motionPreference.matches || !finePointer.matches || event.pointerType === 'touch') return;
    const rect = surface.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, event.clientY - rect.top));
    if (frame !== null) cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      surface.style.setProperty('--light-x', `${x}px`);
      surface.style.setProperty('--light-y', `${y}px`);
      if (surface.classList.contains('hero-sculpture')) {
        surface.style.setProperty('--sculpture-x', `${(0.5 - y / rect.height) * 8}deg`);
        surface.style.setProperty('--sculpture-y', `${(x / rect.width - 0.5) * 8}deg`);
      }
      frame = null;
    });
  });
  surface.addEventListener('pointerleave', resetLight);
  surface.addEventListener('focusin', resetLight);
});
const clearLights = () => resetLights.forEach(reset => reset());
motionPreference.addEventListener('change', clearLights);
finePointer.addEventListener('change', clearLights);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearLights(); });
