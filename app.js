'use strict';

const STORAGE_KEY = 'resume-builder.v1';
const ACCENT = '#46535c'; // спокойный графитовый
const OLD_ACCENT = '#2457d6'; // прежний синий по умолчанию — заменяется на новый

// Повторяющиеся разделы: [ключ поля, подпись, тип]
const LISTS = {
  experience: { title: 'Опыт работы', add: 'место работы', fields: [['role', 'Должность'], ['company', 'Компания'], ['from', 'Начало'], ['to', 'Окончание'], ['text', 'Обязанности и достижения (по пункту на строку)', 'area']] },
  education: { title: 'Образование', add: 'учебное заведение', fields: [['place', 'Учебное заведение'], ['degree', 'Специальность / степень'], ['from', 'Начало'], ['to', 'Окончание']] },
  projects: { title: 'Проекты и курсы', add: 'проект или курс', fields: [['name', 'Название'], ['link', 'Ссылка'], ['text', 'Описание', 'area']] },
  languages: { title: 'Языки', add: 'язык', fields: [['name', 'Язык'], ['level', 'Уровень']] },
};
const PERSONAL = [['name', 'Имя и фамилия'], ['role', 'Желаемая должность'], ['email', 'Email'], ['phone', 'Телефон'], ['city', 'Город'], ['link', 'Сайт / LinkedIn / GitHub']];
const TEMPLATES = { modern: 'Современный', classic: 'Классический', columns: 'Две колонки' };
const HEADINGS = {
  ru: { summary: 'О себе', experience: 'Опыт работы', education: 'Образование', projects: 'Проекты и курсы', skills: 'Навыки', languages: 'Языки', now: 'настоящее время' },
  en: { summary: 'Profile', experience: 'Experience', education: 'Education', projects: 'Projects & Courses', skills: 'Skills', languages: 'Languages', now: 'present' },
};

const $ = (id) => document.getElementById(id);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const str = (v) => (typeof v === 'string' ? v : '');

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
  };
  for (const [key] of PERSONAL) r[key] = str(raw[key]);
  for (const [key, cfg] of Object.entries(LISTS)) {
    const items = Array.isArray(raw[key]) ? raw[key] : [];
    r[key] = items.map((item) => Object.fromEntries(cfg.fields.map(([f]) => [f, str(item?.[f])])));
  }
  return r;
}

function sample() {
  return normalize({
    title: 'Пример резюме', name: 'Anna Smith', role: 'Frontend Developer',
    email: 'anna@example.com', phone: '+000 00 000-00-00', city: 'Minsk', link: 'github.com/example',
    summary: 'I build interfaces that are easy to use. This is a sample — replace it with your own text.',
    skills: 'JavaScript, TypeScript, React, HTML, CSS, Git',
    experience: [{ role: 'Frontend Developer', company: 'Example LLC', from: '2023', text: 'Migrated the customer dashboard to React\nCut page load time in half' }],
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

  const listBlocks = Object.entries(LISTS).map(([key, cfg]) => {
    const items = r[key].map((item, i) => {
      const move = (d) => () => {
        [r[key][i], r[key][i + d]] = [r[key][i + d], r[key][i]];
        renderEditor(); changed();
      };
      const fields = cfg.fields.map(([f, label, type]) => field(label, item[f], set(item, f), type));
      return el('div', { className: 'item' }, fields,
        el('div', { className: 'item-actions' },
          button('↑', move(-1), { disabled: i === 0, title: 'Выше' }),
          button('↓', move(1), { disabled: i === r[key].length - 1, title: 'Ниже' }),
          button('Убрать', () => {
            if (Object.values(item).some(Boolean) && !confirm('Убрать эту запись?')) return;
            r[key].splice(i, 1); renderEditor(); changed();
          }, { className: 'danger' })));
    });
    return block(cfg.title, items, button('+ Добавить ' + cfg.add, () => {
      r[key].push(Object.fromEntries(cfg.fields.map(([f]) => [f, ''])));
      renderEditor(); changed();
    }));
  });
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
    block('Навыки', field('Через запятую', r.skills, set(r, 'skills'), 'area')),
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
  const filled = (key) => r[key].filter((item) => Object.values(item).some((v) => v.trim()));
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

  const contacts = [
    r.email && el('a', { href: 'mailto:' + r.email }, r.email),
    r.phone && el('span', {}, r.phone),
    r.city && el('span', {}, r.city),
    linkTo(r.link),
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
  const skills = r.skills.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);

  const main = [
    r.summary.trim() && section('summary', el('p', {}, r.summary.trim())),
    experience.length && section('experience', experience.map((x) => entry(x.role, dates(x), x.company, bullets(x.text)))),
    education.length && section('education', education.map((x) => entry(x.place, dates(x), x.degree))),
    projects.length && section('projects', projects.map((x) => entry(x.name, null, linkTo(x.link), x.text && el('p', {}, x.text)))),
  ].filter(Boolean);
  const side = [
    skills.length && section('skills', el('div', { className: 'cv-tags' }, skills.map((s) => el('span', {}, s)))),
    languages.length && section('languages', languages.map((x) => el('div', {}, [x.name, x.level].filter(Boolean).join(' — ')))),
  ].filter(Boolean);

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
