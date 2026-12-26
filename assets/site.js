// DocVille Medical Centre concept. Nothing on these pages sends, dials or stores anything.
const TOAST_MS = 4000;
const OPENS = 8;
const CLOSES = 20;
const HOLIDAYS_SHOWN = 4;
const RISING = '.care__grid li, .house__words, .steps li, .faq details, .branch';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
// The smallest possible WebP picture, used only to ask the browser whether it can open one.
const TINY_WEBP = 'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA';

const BRANCHES = {
  mbare: { where: 'Mbare National, No. 2 Sixth Street', cards: 'Debit cards', sameHoursOnHolidays: false },
  'haig-park': { where: 'Haig Park, No. 5, 58th Crescent', cards: 'Debit and credit cards', sameHoursOnHolidays: true },
};
const TIMES = {
  morning: { label: 'Morning, 8 to 12', ends: 12 },
  afternoon: { label: 'Afternoon, 12 to 5', ends: 17 },
  evening: { label: 'Evening, 5 to 8', ends: CLOSES },
};
// Zimbabwe's public holidays. When one falls on a Sunday, the Monday is a holiday too. Add 2028 before the end of 2027.
const HOLIDAYS = [
  ['2026-12-25', 'Christmas Day'], ['2026-12-26', 'Boxing Day'],
  ['2027-01-01', 'New Year’s Day'], ['2027-02-21', 'National Youth Day'], ['2027-02-22', 'Youth Day holiday'],
  ['2027-03-26', 'Good Friday'], ['2027-03-27', 'Easter Saturday'], ['2027-03-28', 'Easter Sunday'], ['2027-03-29', 'Easter Monday'],
  ['2027-04-18', 'Independence Day'], ['2027-04-19', 'Independence holiday'], ['2027-05-01', 'Workers’ Day'], ['2027-05-25', 'Africa Day'],
  ['2027-08-09', 'Heroes’ Day'], ['2027-08-10', 'Defence Forces Day'], ['2027-09-15', 'Munhumutapa Day'], ['2027-12-22', 'Unity Day'],
  ['2027-12-25', 'Christmas Day'], ['2027-12-26', 'Boxing Day'], ['2027-12-27', 'Boxing Day holiday'],
];

const $ = (id) => document.getElementById(id);
const chosen = (name) => document.querySelector(`input[name="${name}"]:checked`);
const isHoliday = (date) => HOLIDAYS.some(([day]) => day === date);
const dayAfter = (date) => new Date(Date.parse(`${date}T12:00:00Z`) + ONE_DAY_MS).toISOString().slice(0, 10);
const dayText = (date, style) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { ...style, timeZone: 'UTC' });

function harareNow() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Harare', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (type) => parts.find((part) => part.type === type).value;
  return { date: `${get('year')}-${get('month')}-${get('day')}`, hour: Number(get('hour')) };
}

function toast(message) {
  $('toast').textContent = message;
  $('toast').classList.add('is-on');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $('toast').classList.remove('is-on'), TOAST_MS);
}

function statusFor(branch) {
  const { date, hour } = harareNow();
  const mustCall = (day) => isHoliday(day) && !branch.sameHoursOnHolidays;
  if (mustCall(date)) return { isOpen: false, text: 'Public holiday today, please call first' };
  if (hour < OPENS) return { isOpen: false, text: 'Closed now. Opens today at 8 am' };
  if (hour >= CLOSES && mustCall(dayAfter(date))) return { isOpen: false, text: 'Closed now. Public holiday tomorrow, please call first' };
  if (hour >= CLOSES) return { isOpen: false, text: 'Closed now. Opens at 8 am' };
  return { isOpen: true, text: 'Open now, until 8 pm' };
}

function showStatuses() {
  document.querySelectorAll('[data-status]').forEach((line) => {
    const { isOpen, text } = statusFor(BRANCHES[line.dataset.status]);
    line.textContent = text;
    line.classList.toggle('is-open', isOpen);
  });
}

function openCurtains() {
  const stage = document.querySelector('.stage');
  const photo = stage.querySelector('img');
  const open = () => stage.classList.add('is-ready');
  if (photo.complete && photo.naturalWidth) open();
  else photo.addEventListener('load', open);
}

function showHolidays() {
  const today = harareNow().date;
  const next = HOLIDAYS.filter(([date]) => date >= today).slice(0, HOLIDAYS_SHOWN);
  const items = next.map(([date, name]) => {
    const item = document.createElement('li');
    const add = (tag, text) => item.appendChild(Object.assign(document.createElement(tag), { textContent: text }));
    add('b', dayText(date, { day: 'numeric', month: 'short' }));
    add('span', name);
    add('i', date === today ? 'Today, 8 am to 8 pm' : '8 am to 8 pm');
    return item;
  });
  $('holidays').textContent = '';
  $('holidays').append(...items);
  $('holidays').closest('section').hidden = !items.length;
}

function visitError(date, time) {
  const now = harareNow();
  if (!date) return 'Please choose a day.';
  if (date < now.date) return 'That day has passed. Please choose another.';
  if (date === now.date && now.hour >= TIMES[time].ends) return 'That time has passed today. Please choose a later time or another day.';
  return '';
}

function holidayNote(date, branch) {
  if (!isHoliday(date)) return '';
  return branch.sameHoursOnHolidays ? 'This is a public holiday. Haig Park is open 8 am to 8 pm.' : 'This is a public holiday. Please call Mbare National first.';
}

function updateCard() {
  const date = $('date').value;
  const time = chosen('time').value;
  const branch = BRANCHES[chosen('branch').value];
  const isPast = date && date < harareNow().date;
  $('c-where').textContent = branch.where;
  $('c-cards').textContent = branch.cards;
  $('c-for').textContent = chosen('for').nextElementSibling.textContent;
  $('c-time').textContent = TIMES[time].label;
  $('c-day').textContent = date && !isPast ? dayText(date, { weekday: 'long', day: 'numeric', month: 'long' }) : 'Choose a day';
  $('c-note').textContent = isPast ? '' : holidayNote(date, branch);
  $('c-note').hidden = !$('c-note').textContent;
  $('c-service').hidden = branch !== BRANCHES.mbare || chosen('for').value === 'consultation';
  // Typing 2027 passes through the years 0002, 0020 and 0202, so wait for all four digits before judging the day.
  if (!date) $('date-error').textContent = '';
  if (date >= '1000') $('date-error').textContent = visitError(date, time);
}

function chooseFromLink(name) {
  const wanted = new URLSearchParams(location.search).get(name);
  const match = [...document.querySelectorAll(`input[name="${name}"]`)].find((input) => input.value === wanted);
  if (match) match.checked = true;
}

function setUpRequest() {
  chooseFromLink('branch');
  chooseFromLink('for');
  $('date').min = harareNow().date;
  $('request').addEventListener('input', updateCard);
  $('request').addEventListener('submit', (event) => {
    event.preventDefault();
    const error = visitError($('date').value, chosen('time').value);
    $('date-error').textContent = error;
    if (error) $('date').focus();
    toast(error ? 'Demo only. Nothing was sent. Please check the day and time first.' : 'Demo only. Nothing was sent. On the finished site, the branch you chose gets this request.');
  });
  updateCard();
}

// iPhones that stopped at iOS 12 or 13 cannot open WebP, so every photo has a JPG twin for them.
function setUpPhotos() {
  const test = new Image();
  test.onerror = () => document.querySelectorAll('img[src$=".webp"]').forEach((photo) => {
    photo.src = photo.src.replace('.webp', '.jpg');
  });
  test.src = TINY_WEBP;
}

function setUpDemoButtons() {
  const messages = {
    call: 'Demo only. No call was made. On the finished site, this rings the clinic.',
    whatsapp: 'Demo only. Nothing was sent. On the finished site, this opens WhatsApp.',
  };
  document.querySelectorAll('[data-demo]').forEach((button) => {
    button.addEventListener('click', () => toast(messages[button.dataset.demo]));
  });
}

// On a phone the menu folds away. Without this script it simply stays open.
function setUpMenu() {
  const show = (isOpen) => {
    $('nav').classList.toggle('is-open', isOpen);
    $('menu').setAttribute('aria-expanded', String(isOpen));
  };
  $('menu').addEventListener('click', () => show($('menu').getAttribute('aria-expanded') !== 'true'));
  $('nav').addEventListener('click', (event) => { if (event.target.closest('a')) show(false); });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || $('menu').getAttribute('aria-expanded') !== 'true') return;
    show(false);
    $('menu').focus();
  });
}

// The WhatsApp button follows the visitor, but only once the first screen has gone.
function setUpChat() {
  const first = document.querySelector('.doors, .intro');
  const update = () => document.querySelector('.chat').classList.toggle('is-on', first.getBoundingClientRect().bottom < window.innerHeight / 2);
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

function setUpRises() {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
    // Also show what a link has jumped past, so nothing is blank on the way back up.
    if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
    entry.target.classList.add('is-in');
    observer.unobserve(entry.target);
  }));
  document.querySelectorAll(RISING).forEach((block) => {
    if (block.getBoundingClientRect().top < window.innerHeight) return;
    block.classList.add('rises');
    observer.observe(block);
  });
}

function showToday() {
  showStatuses();
  if ($('holidays')) showHolidays();
}

// One script serves all three pages, so each part starts only where its section exists.
setUpPhotos();
setUpDemoButtons();
setUpMenu();
setUpChat();
setUpRises();
showToday();
// A phone often keeps the page open for hours, so work the times out again when the visitor returns to it.
document.addEventListener('visibilitychange', showToday);
if (document.querySelector('.stage')) openCurtains();
if ($('request')) setUpRequest();
