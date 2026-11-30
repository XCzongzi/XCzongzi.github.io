import { api, message, node } from './api.js';
import { siteConfig } from './site-config.js';
const $ = selector => document.querySelector(selector);
if (siteConfig.adminUrl) $('#admin-link').href = siteConfig.adminUrl;
const tabs = [$('#apply-tab'), $('#status-tab')];
let lastSubmitted = '';
function selectTab(index, focus = false) {
  tabs.forEach((tab, i) => { tab.setAttribute('aria-selected', String(i === index)); tab.tabIndex = i === index ? 0 : -1; $('#' + tab.getAttribute('aria-controls')).hidden = i !== index; });
  history.replaceState(null, '', index ? '#status' : location.pathname);
  if (focus) tabs[index].focus();
}
tabs.forEach((tab, i) => { tab.addEventListener('click', () => selectTab(i)); tab.addEventListener('keydown', event => { if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) { event.preventDefault(); selectTab(event.key === 'Home' ? 0 : event.key === 'End' ? 1 : 1 - i, true); } }); });
if (location.hash === '#status') selectTab(1);
const idInput = $('#game-id');
let checkSequence = 0;
let checkTimer;
async function checkName() {
  const sequence = ++checkSequence;
  const id = idInput.value;
  idInput.setCustomValidity('');
  if (!/^[A-Za-z0-9_]{3,16}$/.test(id)) { message($('#id-message')); return false; }
  message($('#id-message'), '正在检查名称…');
  $('#id-message').classList.remove('error-message');
  try {
    await api(`name/${encodeURIComponent(id)}`);
    if (sequence !== checkSequence || idInput.value !== id) return false;
    message($('#id-message'), '此名称可用'); return true;
  } catch (error) {
    if (sequence !== checkSequence || idInput.value !== id) return false;
    message($('#id-message'), error.message); $('#id-message').classList.add('error-message');
    if (error.status === 409) idInput.setCustomValidity(error.message);
    return false;
  }
}
idInput.addEventListener('input', () => { ++checkSequence; clearTimeout(checkTimer); idInput.setCustomValidity(''); message($('#id-message')); checkTimer = setTimeout(checkName, 650); });
idInput.addEventListener('blur', () => { clearTimeout(checkTimer); void checkName(); });
async function initialize() {
  try {
    const meta = await api('meta');
    for (const question of meta.questions) {
      const field = node('div', 'field'); const label = node('label', '', question.label); label.htmlFor = question.key;
      const input = node('textarea'); input.id = question.key; input.name = question.key; input.rows = 3; input.maxLength = 2000; input.required = true; input.placeholder = question.placeholder;
      field.append(label, input); $('#questions').append(field);
    }
    $('#submit-application').disabled = false;
  } catch (error) { message($('#apply-error'), error.message + '，请刷新页面重试'); }
}
void initialize();
$('#apply-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = $('#submit-application');
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  button.disabled = true; button.textContent = '正在提交…'; message($('#apply-error'));
  const email = $('#email').value.trim(); const gameId = idInput.value;
  const answers = Object.fromEntries([...form.querySelectorAll('textarea')].map(input => [input.name, input.value]));
  try {
    await api('applications', { method: 'POST', body: { email, gameId, answers, emailConfirmed: $('#email-confirmed').checked, website: $('#website').value } });
    lastSubmitted = gameId; $('#submitted-id').textContent = gameId; $('#submitted-email').textContent = email;
    $('#questionnaire').hidden = true; $('#submission-success').hidden = false; $('#submission-success').focus();
    $('#query-id').value = gameId; form.reset(); message($('#id-message')); window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (error) { message($('#apply-error'), error.message); }
  finally { button.disabled = false; button.textContent = '提交申请'; }
});
$('#go-to-status').addEventListener('click', () => { $('#query-id').value = lastSubmitted; selectTab(1); $('#status-form').requestSubmit(); });
$('#status-form').addEventListener('submit', async event => {
  event.preventDefault(); const button = event.currentTarget.querySelector('button');
  button.disabled = true; button.textContent = '查询中…'; message($('#status-error')); $('#status-result').hidden = true;
  try {
    const result = await api('status', { method: 'POST', body: { gameId: $('#query-id').value } });
    $('#status-game-id').textContent = result.gameId; $('#status-label').textContent = result.label;
    $('#status-help').textContent = result.status === 'pending' ? '请耐心等待管理员审核，并及时检查邮箱。' : result.status === 'approved' ? '请及时查收邮件，并留意垃圾邮件。' : '请查看邮箱中的审核结果。您可以调整回答后重新申请。';
    $('#status-result').dataset.status = result.status; $('#status-result').hidden = false;
  } catch (error) { message($('#status-error'), error.message); }
  finally { button.disabled = false; button.textContent = '查询'; }
});
