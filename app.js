const STORAGE_KEY = 'ocular-observations';
const form = document.querySelector('#observation-form');
const savedSection = document.querySelector('.saved-observations');
const observationList = document.querySelector('#observation-list');
const observationCount = document.querySelector('#observation-count');
const dateInput = document.querySelector('#observation-date');
const hourInput = document.querySelector('#observation-hour');
const minuteInput = document.querySelector('#observation-minute');
const secondInput = document.querySelector('#observation-second');
const setTimeButton = document.querySelector('#set-time-button');
const timeOverlay = document.querySelector('#time-overlay');
let observations = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
let timeSetterActive = false;

function populateTimeSelect(select, count) {
  const options = Array.from({ length: count }, (_, value) => {
    const option = document.createElement('option');
    option.value = String(value).padStart(2, '0');
    option.textContent = option.value;
    return option;
  });
  select.replaceChildren(...options);
}

function setCurrentTime() {
  const now = new Date();
  dateInput.value = now.toISOString().slice(0, 10);
  hourInput.value = String(now.getUTCHours()).padStart(2, '0');
  minuteInput.value = String(now.getUTCMinutes()).padStart(2, '0');
  secondInput.value = String(now.getUTCSeconds()).padStart(2, '0');
}

function openTimeSetter() {
  timeSetterActive = true;
  timeOverlay.hidden = false;
  timeOverlay.setAttribute('aria-hidden', 'false');
}

function setTimeFromUserInput(event) {
  if (!timeSetterActive) return;
  event.preventDefault();
  event.stopPropagation();
  setCurrentTime();
  timeSetterActive = false;
  timeOverlay.hidden = true;
  timeOverlay.setAttribute('aria-hidden', 'true');
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(observations));
}

function formatAltitude(observation) {
  const minutes = Number(observation.minutes) + (Number(observation.seconds) || 0) / 60;
  return `${String(observation.degrees).padStart(2, '0')}° ${minutes.toFixed(1).padStart(4, '0')}′`;
}

function renderObservations() {
  savedSection.hidden = observations.length === 0;
  observationCount.textContent = observations.length;
  observationList.innerHTML = observations.map((observation) => `
    <li>
      <time datetime="${observation.time}">${new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(observation.time))} UTC</time>
      <strong>${formatAltitude(observation)}</strong>
      <span>${observation.horizon} horizon</span>
    </li>
  `).join('');
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const formData = new FormData(form);
  observations.unshift({
    time: `${formData.get('date')}T${formData.get('hour')}:${formData.get('minute')}:${formData.get('second')}Z`,
    degrees: formData.get('degrees'),
    minutes: formData.get('minutes'),
    horizon: formData.get('horizon'),
  });
  save();
  renderObservations();
  form.reset();
  setCurrentTime();
  document.querySelector('[name="degrees"]').focus();
});

populateTimeSelect(hourInput, 24);
populateTimeSelect(minuteInput, 60);
populateTimeSelect(secondInput, 60);
setCurrentTime();
renderObservations();
setTimeButton.addEventListener('click', openTimeSetter);
timeOverlay.addEventListener('click', setTimeFromUserInput);
document.addEventListener('keydown', setTimeFromUserInput);

let deferredInstall;
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstall = event;
  document.querySelector('#install-button').hidden = false;
});

document.querySelector('#install-button').addEventListener('click', async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  deferredInstall = null;
  document.querySelector('#install-button').hidden = true;
});

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js'));