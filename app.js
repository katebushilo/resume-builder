'use strict';

const STORAGE_KEY = 'resume-builder.v1';
const ACCENT = '#46535c'; // спокойный графитовый
const OLD_ACCENT = '#2457d6'; // прежний синий по умолчанию — заменяется на новый

// Проект внутри места работы
const PROJECT_FIELDS = [['position', 'Название позиции'], ['from', 'Начало работы над проектом'], ['to', 'Окончание'], ['name', 'Название проекта'], ['about', 'Описание проекта', 'area'], ['duties', 'Обязанности (по пункту на строку)', 'area'], ['stack', 'Тех. стек', 'area']];

// Повторяющиеся разделы: [ключ поля, подпись, тип]
const LISTS = {
  experience: { title: 'Опыт работы', add: 'место работы', fields: [['role', 'Должность'], ['company', 'Компания'], ['from', 'Начало'], ['to', 'Окончание'], ['text', 'Обязанности и достижения (по пункту на строку)', 'area'], ['projects', 'Проекты', 'projects']] },
  education: { title: 'Образование', add: 'учебное заведение', fields: [['place', 'Учебное заведение'], ['degree', 'Специальность / степень'], ['from', 'Начало'], ['to', 'Окончание']] },
  projects: { title: 'Курсы', add: 'курс', fields: [['name', 'Название'], ['link', 'Ссылка'], ['text', 'Описание', 'area']] },
  languages: { title: 'Языки', add: 'язык', fields: [['name', 'Язык'], ['level', 'Уровень']] },
};
const PERSONAL = [['name', 'Имя и фамилия'], ['role', 'Желаемая должность'], ['email', 'Email'], ['phone', 'Телефон'], ['city', 'Адрес'], ['link', 'Сайт / LinkedIn / GitHub']];
const TEMPLATES = { modern: 'Современный', classic: 'Классический', columns: 'Две колонки' };
const HEADINGS = {
  ru: { summary: 'О себе', experience: 'Опыт работы', education: 'Образование', projects: 'Курсы', project: 'Проект', stack: 'Тех. стек', skills: 'Навыки', areas: 'Сферы деятельности', tools: 'Технологии и инструменты', languages: 'Языки', now: 'настоящее время', phone: 'Тел.', address: 'Адрес', site: 'Сайт' },
  en: { summary: 'Profile', experience: 'Experience', education: 'Education', projects: 'Courses', project: 'Project', stack: 'Tech stack', skills: 'Skills', areas: 'Areas of Expertise', tools: 'Technologies & Tools', languages: 'Languages', now: 'present', phone: 'Tel', address: 'Address', site: 'Website' },
};

const $ = (id) => document.getElementById(id);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const str = (v) => (typeof v === 'string' ? v : '');

const emptyItem = (fields) => Object.fromEntries(fields.map(([f, , type]) => [f, type === 'projects' ? [] : '']));
const hasText = (v) => (Array.isArray(v) ? v.some(hasText) : typeof v === 'object' ? Object.values(v).some(hasText) : v.trim() !== '');

// Раньше проекты были строками текста — каждая строка становится названием проекта
function normalizeProjects(raw) {
  const items = typeof raw === 'string'
    ? raw.split('\n').filter((line) => line.trim()).map((name) => ({ name: name.trim() }))
    : Array.isArray(raw) ? raw : [];
  return items.map((item) => Object.fromEntries(PROJECT_FIELDS.map(([f]) => [f, str(item?.[f])])));
}

// Приводит любые данные (из хранилища или файла) к ожидаемой форме
function normalize(raw = {}) {
  const r = {
    id: str(raw.id) || uid(),
    title: str(raw.title) || 'Новое резюме',
    template: Object.hasOwn(TEMPLATES, raw.template) ? raw.template : 'modern',
    lang: raw.lang === 'ru' ? 'ru' : 'en',
    accent: /^#[0-9a-f]{6}$/i.test(raw.accent) && raw.accent !== OLD_ACCENT ? raw.accent : ACCENT,
    photo: /^data:image\/(png|jpeg|webp);base64,/.test(raw.photo) ? raw.photo : '',
    summary: str(raw.summary),
    skills: str(raw.skills),
    areas: str(raw.areas),
    tools: str(raw.tools),
  };
  for (const [key] of PERSONAL) r[key] = str(raw[key]);
  for (const [key, cfg] of Object.entries(LISTS)) {
    const items = Array.isArray(raw[key]) ? raw[key] : [];
    r[key] = items.map((item) => Object.fromEntries(cfg.fields.map(([f, , type]) => [f, type === 'projects' ? normalizeProjects(item?.[f]) : str(item?.[f])])));
  }
  return r;
}

function sample() {
  return normalize({
    title: 'Пример резюме', name: 'Anna Smith', role: 'Frontend Developer',
    email: 'anna@example.com', phone: '+000 00 000-00-00', city: 'Minsk, Belarus', link: 'linkedin.com/in/example',
    summary: 'I build interfaces that are easy to use. This is a sample — replace it with your own text.',
    areas: 'FinTech, E-commerce',
    skills: 'UI development, Code review, Accessibility',
    tools: 'JavaScript\nTypeScript\nReact\nHTML\nCSS\nGit',
    experience: [{ role: 'Frontend Developer', company: 'Example LLC', from: '2023', text: 'Migrated the customer dashboard to React\nCut page load time in half', projects: [{ position: 'Frontend Developer', from: '2023', to: '2025', name: 'Customer dashboard redesign', about: 'A self-service portal where customers manage orders and invoices.', duties: 'Designed reusable UI components\nReviewed code', stack: 'React, TypeScript, Vite' }] }],
    education: [{ place: 'University of Technology', degree: 'BSc in Computer Science', from: '2018', to: '2022' }],
    languages: [{ name: 'Russian', level: 'native' }, { name: 'English', level: 'B2' }],
  });
}

function load() {
  let saved = null;
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (text) saved = JSON.parse(text);
  } catch (e) {
    console.error('Не удалось прочитать сохранённые данные', e);
    // не затираем повреждённые данные — откладываем копию
    try { localStorage.setItem(STORAGE_KEY + '.broken', localStorage.getItem(STORAGE_KEY)); } catch {}
  }
  const resumes = Array.isArray(saved?.resumes) ? saved.resumes.map(normalize) : [];
  if (!resumes.length) resumes.push(sample());
  const current = resumes.some((r) => r.id === saved?.current) ? saved.current : resumes[0].id;
  return { resumes, current };
}

let state = load();
const resume = () => state.resumes.find((r) => r.id === state.current);

function save() {
  const status = $('status');
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    status.textContent = 'Сохранено';
    status.className = '';
  } catch (e) {
    console.error(e);
    status.textContent = 'Не сохранено! Скачайте резервную копию';
    status.className = 'error';
  }
}

// Создание DOM-элементов; текст всегда вставляется как текст, не как HTML
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.flat().filter(Boolean));
  return node;
}

/* ---------- Редактор ---------- */

// Карточки записей с кнопками; проекты внутри места работы строятся так же
function listEditor(list, fields, addLabel) {
  const redraw = () => { renderEditor(); changed(); };
  const items = list.map((item, i) => {
    const move = (d) => () => { [list[i], list[i + d]] = [list[i + d], list[i]]; redraw(); };
    const controls = fields.map(([f, label, type]) => (type === 'projects'
      ? el('div', { className: 'sublist' }, el('strong', {}, label), listEditor(item[f], PROJECT_FIELDS, 'проект'))
      : field(label, item[f], (v) => { item[f] = v; }, type)));
    return el('div', { className: 'item' }, controls,
      el('div', { className: 'item-actions' },
        button('↑', move(-1), { disabled: i === 0, title: 'Выше' }),
        button('↓', move(1), { disabled: i === list.length - 1, title: 'Ниже' }),
        button('Убрать', () => {
          if (hasText(item) && !confirm('Убрать эту запись?')) return;
          list.splice(i, 1); redraw();
        }, { className: 'danger' })));
  });
  return [...items, button('+ Добавить ' + addLabel, () => { list.push(emptyItem(fields)); redraw(); })];
}

function field(label, value, oninput, type) {
  const control = el(type === 'area' ? 'textarea' : 'input');
  control.value = value;
  control.addEventListener('input', () => { oninput(control.value); changed(); });
  return el('label', {}, label, control);
}

function select(label, value, options, key) {
  const control = el('select', {}, Object.entries(options).map(([v, t]) => el('option', { value: v }, t)));
  control.value = value;
  control.addEventListener('change', () => { resume()[key] = control.value; changed(); });
  return el('label', {}, label, control);
}

function button(text, onclick, extra = {}) {
  return el('button', { type: 'button', textContent: text, onclick, ...extra });
}

const block = (title, ...children) => el('fieldset', {}, el('legend', {}, title), ...children);

function renderEditor() {
  const r = resume();
  const set = (obj, key) => (v) => { obj[key] = v; };

  const color = el('input', { type: 'color', value: r.accent });
  color.addEventListener('input', () => { r.accent = color.value; changed(); });

  const photo = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp' });
  photo.addEventListener('change', () => photo.files[0] && setPhoto(r, photo.files[0]));

  const title = field('Название в списке (не попадает в резюме)', r.title, (v) => { r.title = v; renderSelect(); });

  const listBlocks = Object.entries(LISTS).map(([key, cfg]) =>
    block(cfg.title, listEditor(r[key], cfg.fields, cfg.add)));
  const [experience, education, projects, languages] = listBlocks;

  $('editor').replaceChildren(
    block('Оформление', title,
      el('div', { className: 'row' },
        select('Шаблон', r.template, TEMPLATES, 'template'),
        select('Язык заголовков', r.lang, { ru: 'Русский', en: 'English' }, 'lang')),
      el('label', {}, 'Цвет акцента', color)),
    block('Личные данные',
      PERSONAL.map(([key, label]) => field(label, r[key], set(r, key))),
      el('label', {}, 'Фото (необязательно)', photo),
      r.photo && button('Убрать фото', () => { r.photo = ''; renderEditor(); changed(); })),
    block('О себе', field('Кратко о вашем опыте и целях', r.summary, set(r, 'summary'), 'area')),
    experience,
    education,
    block('Сферы деятельности', field('Через запятую', r.areas, set(r, 'areas'), 'area')),
    block('Навыки', field('Через запятую', r.skills, set(r, 'skills'), 'area')),
    block('Технологии и инструменты', field('Каждый пункт с новой строки', r.tools, set(r, 'tools'), 'area')),
    projects,
    languages,
  );
}

// Уменьшаем фото, чтобы оно помещалось в хранилище браузера
async function setPhoto(r, file) {
  try {
    const bitmap = await createImageBitmap(file);
    const side = Math.min(bitmap.width, bitmap.height);
    const canvas = el('canvas', { width: 400, height: 400 });
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 400, 400);
    ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 400, 400);
    r.photo = canvas.toDataURL('image/jpeg', 0.88);
    renderEditor(); changed();
  } catch {
    alert('Не удалось прочитать изображение. Подойдёт JPG, PNG или WebP.');
  }
}

/* ---------- Предпросмотр ---------- */

function linkTo(text) {
  if (!text) return null;
  const href = /^https?:\/\//i.test(text) ? text : /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(text) ? 'https://' + text : '';
  return href ? el('a', { href }, text) : el('span', {}, text);
}

function renderPreview() {
  const r = resume();
  const h = HEADINGS[r.lang];
  const filled = (key) => r[key].filter(hasText);
  const section = (key, content) => el('section', { className: 'cv-section' }, el('h2', {}, h[key]), content);
  const dates = (item) => {
    const text = item.from && !item.to ? `${item.from} — ${h.now}` : [item.from, item.to].filter(Boolean).join(' — ');
    return text && el('span', { className: 'cv-dates' }, text);
  };
  const entry = (title, aside, sub, body) => el('div', { className: 'cv-entry' },
    el('div', { className: 'cv-line' }, el('h3', {}, title), aside),
    sub && el('div', { className: 'cv-sub' }, sub),
    body);
  const bullets = (text) => {
    const lines = text.split('\n').map((l) => l.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean);
    return lines.length && el('ul', {}, lines.map((l) => el('li', {}, l)));
  };
  const project = (x) => el('div', { className: 'cv-project' },
    el('div', { className: 'cv-line' }, el('h4', {}, x.position), dates(x)),
    x.name && el('div', {}, el('strong', {}, h.project + ': '), x.name),
    x.about.trim() && el('p', {}, x.about.trim()),
    bullets(x.duties),
    x.stack.trim() && el('div', { className: 'cv-stack' }, el('strong', {}, h.stack + ': '), x.stack.split('\n').map((v) => v.trim()).filter(Boolean).join(', ')));
  const contact = (label, node) => el('span', {}, label + ': ', node);
  // подпись ссылки зависит от адреса
  const linkLabel = /linkedin\.com/i.test(r.link) ? 'LinkedIn' : /github\.com/i.test(r.link) ? 'GitHub' : h.site;
  const contacts = [
    r.email && contact('Email', el('a', { href: 'mailto:' + r.email }, r.email)),
    r.phone && contact(h.phone, r.phone),
    r.city && contact(h.address, r.city),
    r.link && contact(linkLabel, linkTo(r.link)),
  ];
  const head = el('header', { className: 'cv-head' },
    r.photo && el('img', { src: r.photo, alt: '' }),
    el('div', {},
      el('h1', {}, r.name),
      r.role && el('div', { className: 'cv-role' }, r.role),
      el('div', { className: 'cv-contacts' }, contacts.filter(Boolean))));

  const experience = filled('experience');
  const education = filled('education');
  const projects = filled('projects');
  const languages = filled('languages');

  // разделы-списки: значения через запятую выводятся метками
  const tags = (key) => {
    const list = r[key].split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
    return list.length && section(key, el('div', { className: 'cv-tags' }, list.map((s) => el('span', {}, s))));
  };
  // технологии выводятся построчно: одна строка поля — одна строка резюме
  const toolLines = r.tools.split('\n').map((s) => s.trim()).filter(Boolean);
  const tools = toolLines.length && section('tools', el('div', { className: 'cv-tags cv-tags-lines' }, toolLines.map((line) => el('span', {}, line))));

  const main = [
    r.summary.trim() && section('summary', el('p', {}, r.summary.trim())),
    tags('areas'),
    experience.length && section('experience', experience.map((x) => entry(x.role, dates(x), x.company, [bullets(x.text), ...x.projects.filter(hasText).map(project)].filter(Boolean)))),
    education.length && section('education', education.map((x) => entry(x.place, dates(x), x.degree))),
    projects.length && section('projects', projects.map((x) => entry(x.name, null, linkTo(x.link), x.text && el('p', {}, x.text)))),
  ].filter(Boolean);
  // технологии и языки стоят в один ряд; в узкой боковой колонке — друг под другом
  const row = [
    tools,
    languages.length && section('languages', languages.map((x) => el('div', {}, [x.name, x.level].filter(Boolean).join(' — ')))),
  ].filter(Boolean);
  const side = [tags('skills'), row.length && el('div', { className: 'cv-row' }, row)].filter(Boolean);

  const root = $('resume');
  root.className = 'tpl-' + r.template;
  root.lang = r.lang;
  root.style.setProperty('--accent', r.accent);
  root.replaceChildren(head, el('div', { className: 'cv-body' },
    el('div', { className: 'cv-main' }, main),
    el('div', { className: 'cv-side' }, side)));
  fitSheet();
}

// Масштабирует лист под ширину окна (на печать не влияет)
function fitSheet() {
  const sheet = $('sheet');
  const pane = sheet.closest('.preview');
  sheet.style.zoom = 1;
  const scale = Math.min(1, (pane.clientWidth - 32) / sheet.offsetWidth);
  sheet.style.zoom = scale;
}

/* ---------- Список резюме и файлы ---------- */

function renderSelect() {
  $('resumeSelect').replaceChildren(...state.resumes.map((r) => el('option', { value: r.id }, r.title || 'Без названия')));
  $('resumeSelect').value = state.current;
}

function changed() { renderPreview(); save(); }
function renderAll() { renderSelect(); renderEditor(); renderPreview(); }

function add(r) {
  state.resumes.push(r);
  state.current = r.id;
  renderAll(); save();
}

$('resumeSelect').addEventListener('change', (e) => { state.current = e.target.value; renderAll(); save(); });
$('newBtn').onclick = () => add(normalize());
$('copyBtn').onclick = () => add(normalize({ ...structuredClone(resume()), id: '', title: resume().title + ' (копия)' }));
$('deleteBtn').onclick = () => {
  if (!confirm(`Удалить резюме «${resume().title}»? Отменить это нельзя.`)) return;
  state.resumes = state.resumes.filter((r) => r.id !== state.current);
  if (!state.resumes.length) state.resumes.push(normalize());
  state.current = state.resumes[0].id;
  renderAll(); save();
};

const safeName = (s) => s.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'resume';

$('exportBtn').onclick = () => {
  const blob = new Blob([JSON.stringify(resume(), null, 2)], { type: 'application/json' });
  const a = el('a', { href: URL.createObjectURL(blob), download: safeName(resume().title) + '.json' });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('importBtn').onclick = () => $('importFile').click();
$('importFile').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!data || typeof data.title !== 'string') throw new Error('not a resume');
    add(normalize({ ...data, id: '' }));
  } catch {
    alert('Это не файл резервной копии резюме.');
  }
});

// Имя PDF-файла берётся из заголовка страницы
const pageTitle = document.title;
window.addEventListener('beforeprint', () => {
  document.title = safeName([resume().name, resume().role].filter(Boolean).join(' — '));
});
window.addEventListener('afterprint', () => { document.title = pageTitle; });
$('pdfBtn').onclick = () => window.print();

window.addEventListener('resize', fitSheet);
// Изменения из другой вкладки, чтобы вкладки не затирали друг друга
window.addEventListener('storage', (e) => {
  if (e.key !== STORAGE_KEY) return;
  const current = state.current;
  state = load();
  if (state.resumes.some((r) => r.id === current)) state.current = current;
  renderAll();
});

renderAll();
