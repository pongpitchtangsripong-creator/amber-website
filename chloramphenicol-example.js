const element = id => document.getElementById(id);
const exposure = element('demo-exposure');
const playback = element('demo-playback');
const pause = element('demo-pause');
const pathway = element('demo-pathway');
const labels = element('demo-labels');
const scrub = element('demo-time');
const doses = [0, 0.7, 2.2, 6, 25];
const amber = '#ffbb69', green = '#83d5b9';
let time = 0, minutes = 50, previous = null;
let running = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const pathwayNotes = {
  all: 'Follow the transport paths and the ribosome response.',
  entry: 'The entry path runs from outside the cell through the periplasm to the cytoplasm.',
  exit: 'Efflux returns chloramphenicol toward the periplasm. Diffusion can carry it back outside.',
  translation: 'Chloramphenicol binding to the 50S subunit reduces the pool available for active ribosomes.',
};
const cell = element('demo-cell').getContext('2d');
function dot(ctx, x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

// Approximate per-cell counts read at whole minutes from the active-70S panel of Figure A7.
const active70STraces = [null, [null, 24800, 19800, 18500, 18500, 18400, 18700, null, 16400, null, 16700, null, null, 15000, null, 15700, 15700, 15000, null, null, 15600, 15800, 16000, 16100, 16300, 16500, 16700, 16900, 17100, 17400, 17600, 17700, 18000, 18200, 18400, 18600, 18800, 19100, 19300, 19500, 19800, 20000, 20200, 20500, 20700, 20900, 21200, 21400, 21700, 21900, 22100, 22400, 22000, 21600, 20400, 20200, 19500, 18200, 18100, 18000, 17900, 18100, 18300, 18000, 17300, 16500, 16000, 15800, 15700, 15400, 15100, 15300, 15200, 15100, 15200, 14900, 14700, null, 15200, 15100, 15300, 15400, 15600, 15700, 15700, 16300, 16300, 16400, 16600, 16800, 17000, 17100, 17400, 17500, 17700, 17900, 18100, 18300, 18500, 18700, 18900], [null, 24500, 19100, null, 17900, 18100, 17700, 16400, 15800, null, 16000, 15700, 14600, 14700, null, 15200, 15200, 15400, 15300, 15300, 15000, 15200, 15400, 15500, 15700, 15800, 16000, 16100, 16300, 16500, 16600, 16800, 17000, 17100, 17300, 17500, 17700, 17900, 18000, 18200, 18400, 18500, 18700, 18900, 19000, 19200, 19400, 19600, 19800, 20000, 20100, 20300, 20500, 20600, 20800, 21000, 21200, 21400, 21500, 21500, 21200, 20800, 21000, 20600, 20000, 18600, 17300, 17000, 17100, 17200, 17400, 17500, 17600, 17600, 17100, 16000, 15400, 15100, 14700, 14700, 14800, 14900, 14800, 14500, 14300, 14400, 14500, 14600, 14700, 14800, 14900, 15000, 14900, 14700, 14400, 14400, 14500, 14600, null, 15000, 15000], [null, 23700, 17500, 17200, 16500, 16500, 16700, 16800, 16800, 16000, 14900, 15100, 15200, 15400, 15200, 14500, 14400, 14300, 14500, 14600, 14700, 14900, 14900, 15000, 14900, 14700, 14600, 14800, 14900, 15100, 15200, 15300, 15500, 15600, 15700, 15900, 16000, 16100, 16200, 16400, 16500, 16600, 16700, 16900, 17000, 17100, 17300, 17400, 17500, 17600, 17800, 17900, 18000, 18100, 18200, 18300, 18400, 18600, 18600, 18800, 18900, 19000, 19100, 19200, 19200, 19400, 19400, 19500, 19600, 19700, 19800, 19900, 20000, 20100, 20200, 20300, 19900, 19800, 19400, 19000, 18800, 18500, 18200, 17800, 16700, 15800, 15500, 15600, 15600, 15700, 15800, 15900, 15900, 16000, 15600, 15000, 14900, 14900, 14700, 14500, 14100], [22500, 19500, 16000, 15000, 14600, 14500, 14500, 14000, 13600, 13600, 13400, 13300, 13000, 13300, 13400, 13600, 13800, 13900, 14100, 14200, 14300, 13600, 13400, 12800, 12900, 13000, 13100, 13200, 13300, 13300, 13100, 12800, 12900, 12600, 12400, 12400, 12500, 12600, 12700, 12700, 12800, 12900, 12900, 13000, 13100, 13100, 13200, 13200, 13000, 12900, 12700, 12700, 12800, 12800, 12900, 12900, 12900, 12900, 13000, 13000, 13000, 13000, 13100, 13100, 13100, 13100, 13200, 13200, 13200, 13300, 13300, 13300, 13300, 13300, 13300, 13400, 13400, 13400, 13400, 13400, 13400, 13500, 13500, 13500, 13500, 13500, 13500, 13600, 13600, 13600, 13600, 13600, 13600, 13700, 13700, 13700, 13700, 13800, 13700, 13800, 13800]];

let selectedDose = Number(exposure.value);
let compareDose = null;

// Fill only gaps bounded by two visible readings from the same trace.
const filledTraces = active70STraces.map(trace => trace && trace.map((value, minute) => {
  if (value !== null) return value;
  let left = minute - 1;
  let right = minute + 1;
  while (left >= 0 && trace[left] === null) left--;
  while (right < trace.length && trace[right] === null) right++;
  if (left < 0 || right === trace.length) return null;
  const fraction = (minute - left) / (right - left);
  return Math.round((trace[left] + fraction * (trace[right] - trace[left])) / 100) * 100;
}));

function drawCell() {
  const index = Number(exposure.value);
  const trace = active70STraces[index];
  const minute = Math.round(minutes);
  const count = filledTraces[index]?.[minute] ?? null;
  const text = count === null ? (trace ? 'Readings start at 1 min' : 'Control · not plotted in A7')
    : '≈ ' + count.toLocaleString('en-US') + ' per cell' +
      (trace[minute] === null ? ' (interpolated)' : '');
  element('active-count').textContent = text;
  for (let i = 1; i < doses.length; i++) {
    const output = element('dose-count-' + i);
    const reading = filledTraces[i][minute];
    const display = reading === null ? 'From 1 min' : '≈ ' + reading.toLocaleString('en-US') +
      (active70STraces[i][minute] === null ? '*' : '');
    if (output.textContent !== display) output.textContent = display;
    const bar = element('dose-bar-' + i);
    bar.style.width = reading === null ? '0%' : (100 * reading / 30000) + '%';
    bar.parentElement.hidden = reading === null;
    output.parentElement.classList.toggle('current-dose', index === i);
  }
  const prior = filledTraces[compareDose]?.[minute] ?? null;
  const comparing = prior !== null && count !== null;
  const delta = comparing ? count - prior : 0;
  element('count-change').textContent = comparing
    ? 'At ' + Math.round(minutes) + ' min: ' + Math.abs(delta).toLocaleString('en-US') +
      (delta < 0 ? ' fewer' : delta > 0 ? ' more' : ' difference') +
      ' per cell than at ' + doses[compareDose] + ' µM.'
    : '';
  cell.clearRect(0, 0, 720, 270);
  const bands = [
    {left: 20, width: 150, label: 'Outside', color: '#24232b'},
    {left: 174, width: 130, label: 'Periplasm', color: '#342920'},
    {left: 308, width: 392, label: 'Cytoplasm', color: '#1d2b2b'},
  ];

  for (const band of bands) {
    cell.fillStyle = band.color;
    cell.fillRect(band.left, 54, band.width, 174);
    cell.fillStyle = '#f5f0e8';
    cell.font = '600 20px system-ui';
    if (labels.checked) cell.fillText(band.label, band.left + 8, 38);
  }

  cell.fillStyle = '#a77f58';
  cell.fillRect(170, 54, 4, 174);
  cell.fillRect(304, 54, 4, 174);

  const view = pathway.value;
  if (view === 'all' || view === 'entry') {
    drawPath(52, 666, 97, amber, 'Entry', false);
  }
  if (view === 'all' || view === 'exit') {
    drawPath(666, 52, 133, '#a9c8ef', 'Return / efflux', true);
  }
  if (view === 'all' || view === 'translation') {
    cell.fillStyle = '#416750';
    cell.fillRect(346, 157, 126, 35);
    if (count !== null) {
      const left = 26, width = 668, y = 242;
      cell.fillStyle = '#343d40';
      cell.fillRect(left, y, width, 16);
      cell.fillStyle = green;
      cell.fillRect(left, y, width * count / 30000, 16);
      if (comparing) {
        const mark = left + width * prior / 30000;
        cell.fillStyle = '#ffbf73';
        cell.fillRect(mark - 2, y - 5, 4, 26);
      }
    }
    cell.fillStyle = '#f5f0e8';
    cell.font = '16px system-ui';
    if (labels.checked) {
      cell.fillText('Active 70S', 357, 180);
      cell.fillText(trace ? '50S binding limits activity' : 'No drug exposure', 346, 216);
    }
    if (count === null) {
      cell.fillStyle = '#c1bbc0';
      cell.font = '16px system-ui';
      cell.fillText(trace ? 'Treatment onset' : 'Control · see mass plot', 480, 177);
      return;
    }
    const active = Math.round(count / 1000);
    const start = 482;
    const end = 674;
    const laneY = 174;
    cell.strokeStyle = green;
    cell.lineWidth = 1.5;
    cell.beginPath();
    cell.moveTo(start, laneY);
    cell.lineTo(end, laneY);
    cell.lineTo(end - 8, laneY - 5);
    cell.moveTo(end, laneY);
    cell.lineTo(end - 8, laneY + 5);
    cell.stroke();

    // Fixed slots keep existing dots on their paths when the count changes.
    for (let i = 0; i < active; i++) {
      const slot = (i * 13) % 32;
      const phase = (time * 0.27 + slot / 32) % 1;
      dot(cell, start + phase * (end - start), laneY, 2.6, green);
    }
  }
}

function drawPath(from, to, y, color, name, dashed) {
  const direction = Math.sign(to - from);
  cell.strokeStyle = color;
  cell.lineWidth = 1.5;
  cell.setLineDash(dashed ? [5, 5] : []);
  cell.beginPath();
  cell.moveTo(from, y);
  cell.lineTo(to, y);
  cell.stroke();
  cell.setLineDash([]);
  cell.beginPath();
  cell.moveTo(to - direction * 9, y - 5);
  cell.lineTo(to, y);
  cell.lineTo(to - direction * 9, y + 5);
  cell.stroke();

  if (labels.checked) {
    cell.fillStyle = color;
    cell.font = '16px system-ui';
    cell.fillText(name, 55, y - 8);
  }
  const count = Number(exposure.value) * 3;
  for (let i = 0; i < count; i++) {
    const phase = (time * 0.27 + i / count) % 1;
    dot(cell, from + phase * (to - from), y, 3.4, color);
  }
}


function selectDose() {
  const index = Number(exposure.value);
  if (index !== selectedDose) {
    compareDose = selectedDose;
    selectedDose = index;
  }
  const label = doses[index] + ' µM';
  element('dose-value').textContent = label;
  exposure.setAttribute('aria-valuetext', label);
  element('demo-record').src = 'figures/cam-dose-' + index + '.png';
  element('demo-record').alt = 'Colony mass over time with the ' + label + ' run highlighted';
  drawCell();
}
function render() {
  scrub.value = Math.round(minutes);
  element('time-value').textContent = Math.round(minutes) + ' min';
  element('demo-marker').style.left = (50 + 14.8 * minutes / 100) + '%';
  element('playback-value').textContent = Number(playback.value).toFixed(1) + '×';
  element('demo-pathway-note').textContent = pathwayNotes[pathway.value];
  pause.textContent = running ? 'Pause' : 'Play';
  drawCell();
}
function frame(now) {
  const dt = previous === null ? 0 : Math.min(.05, (now - previous) / 1000);
  previous = now;
  if (running && !document.hidden) {
    time += dt * Number(playback.value);
    minutes = Math.min(100, minutes + dt * Number(playback.value) * 5);
    if (minutes >= 100) running = false;
    render();
  }
  requestAnimationFrame(frame);
}
exposure.addEventListener('input', selectDose);
scrub.addEventListener('input', () => { minutes = Number(scrub.value); running = false; render(); });
[pathway, labels, playback].forEach(control => control.addEventListener('input', render));
pause.addEventListener('click', () => { if (minutes >= 100) minutes = 0; running = !running; render(); });
element('demo-replay').addEventListener('click', () => { minutes = 0; time = 0; running = true; render(); });
element('demo-reset').addEventListener('click', () => {
  compareDose = null; selectedDose = 2; exposure.value = 2; playback.value = 1; pathway.value = 'all'; labels.checked = true;
  minutes = 0; time = 0; selectDose(); render();
});
selectDose(); render(); requestAnimationFrame(frame);
