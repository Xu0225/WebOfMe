const root = document.documentElement;
const views = [...document.querySelectorAll('.view')];
const themeDialog = document.querySelector('#themeDialog');
const commandDialog = document.querySelector('#commandDialog');

function showView(name) {
  views.forEach((view) => view.classList.toggle('active', view.id === `view-${name}`));
  document.querySelectorAll('.nav-item').forEach((item) => item.classList.toggle('active', item.dataset.view === name));
  document.body.classList.toggle('owner-mode', name === 'dashboard');
  [themeDialog, commandDialog].forEach((dialog) => dialog.open && dialog.close());
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

const requestedView = new URLSearchParams(window.location.search).get('view');
if (requestedView && document.querySelector(`#view-${requestedView}`)) showView(requestedView);

document.addEventListener('click', (event) => {
  const viewTrigger = event.target.closest('[data-view]');
  if (viewTrigger) showView(viewTrigger.dataset.view);
  const privateTrigger = event.target.closest('[data-private]');
  if (privateTrigger) {
    document.querySelectorAll('.private-pane').forEach((pane) => pane.classList.toggle('active', pane.id === `private-${privateTrigger.dataset.private}`));
    document.querySelectorAll('.side-item').forEach((item) => item.classList.toggle('active', item.dataset.private === privateTrigger.dataset.private));
  }
});

document.querySelector('#themeButton').addEventListener('click', () => themeDialog.showModal());
document.querySelector('#commandButton').addEventListener('click', () => { commandDialog.showModal(); setTimeout(() => document.querySelector('#commandInput').focus(), 20); });
document.querySelectorAll('.close-dialog').forEach((button) => button.addEventListener('click', () => button.closest('dialog').close()));
document.querySelectorAll('[data-theme-choice]').forEach((button) => button.addEventListener('click', () => {
  const theme = button.dataset.themeChoice;
  root.dataset.theme = theme;
  localStorage.setItem('webofme-theme', theme);
  themeDialog.close();
}));
root.dataset.theme = localStorage.getItem('webofme-theme') || localStorage.getItem('webofxu-theme') || 'cyber';

document.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault(); commandDialog.showModal(); setTimeout(() => document.querySelector('#commandInput').focus(), 20);
  }
});

const answers = {
  '你最熟悉哪些技术？': '根据公开资料，徐主要关注 TypeScript、React、Next.js、PostgreSQL 与 AI 应用工程。他尤其重视清晰的系统边界、数据所有权和长期可维护性。',
  '介绍一下代表项目': '代表项目是 Web of Me：一个连接公开作品集、私人记录与知识问答的个人数字空间。它从模块化单体起步，并为 AI、媒体和后台任务的独立演进保留边界。',
  '你在寻找什么机会？': '公开资料显示，他对能把产品思考、工程实现和 AI 能力结合起来的机会感兴趣，尤其偏好可以长期打磨真实用户体验的项目。'
};

document.querySelectorAll('.suggestion').forEach((button) => button.addEventListener('click', () => ask(button.textContent)));
document.querySelector('#chatForm').addEventListener('submit', (event) => { event.preventDefault(); const input = document.querySelector('#chatInput'); if (input.value.trim()) ask(input.value.trim()); input.value = ''; });

function ask(question) {
  const messages = document.querySelector('#chatMessages');
  const answer = answers[question] || '目前的公开资料没有直接回答这个问题。你可以尝试询问他的项目、技术方向或公开经历。';
  messages.insertAdjacentHTML('beforeend', `<div class="message user"><div><p>${escapeHtml(question)}</p></div></div><div class="message assistant pending"><span class="message-avatar">X</span><div><p>正在检索公开资料…</p></div></div>`);
  const pending = messages.lastElementChild;
  setTimeout(() => { pending.classList.remove('pending'); pending.querySelector('p').textContent = answer; pending.querySelector('div').insertAdjacentHTML('beforeend', '<button class="source">↗ 来源 · 公开资料与项目档案</button>'); pending.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 550);
}

function escapeHtml(value) {
  const node = document.createElement('span'); node.textContent = value; return node.innerHTML;
}

const diaryBody = document.querySelector('#diaryBody');
let saveTimer;
diaryBody.addEventListener('input', () => {
  const state = document.querySelector('#saveState'); state.textContent = '正在编辑'; clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { state.textContent = '正在保存…'; setTimeout(() => state.textContent = `已保存 ${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`, 450); }, 600);
});

document.querySelector('#newDiary').addEventListener('click', () => {
  document.querySelector('.title-input').value = '未命名日记'; diaryBody.value = ''; diaryBody.focus();
});
