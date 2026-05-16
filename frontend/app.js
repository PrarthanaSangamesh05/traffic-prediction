const API = 'http://127.0.0.1:5000/api';

// ── Status badge ─────────────────────────────────────────
function setStatus(msg, type = 'default') {
  const badge = document.getElementById('status-badge');
  const text = document.getElementById('status-text');
  text.textContent = msg;
  badge.style.background = type === 'success' ? '#dcfce7' : type === 'error' ? '#fee2e2' : '#eef2ff';
  badge.style.color = type === 'success' ? '#16a34a' : type === 'error' ? '#dc2626' : '#4f46e5';
  const dot = badge.querySelector('.badge-dot');
  dot.style.background = type === 'success' ? '#16a34a' : type === 'error' ? '#dc2626' : '#4f46e5';
}

// ── Range sliders ─────────────────────────────────────────
document.getElementById('epochs').addEventListener('input', function() {
  document.getElementById('epochs-val').textContent = this.value;
});
document.getElementById('lr').addEventListener('input', function() {
  document.getElementById('lr-val').textContent = (this.value / 1000).toFixed(3);
});
document.getElementById('f-vehicles').addEventListener('input', function() {
  document.getElementById('v-vehicles').textContent = this.value;
});
document.getElementById('f-time').addEventListener('input', function() {
  const h = parseInt(this.value);
  document.getElementById('v-time').textContent = `${String(h).padStart(2,'0')}:00`;
});
document.getElementById('f-signal').addEventListener('input', function() {
  document.getElementById('v-signal').textContent = this.value + 's';
});

// ── Weather buttons ───────────────────────────────────────
let selectedWeather = 0;
document.querySelectorAll('.w-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.w-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedWeather = parseInt(btn.dataset.val);
  });
});

// ── Chart helpers ─────────────────────────────────────────
function setupCanvas(id) {
  const canvas = document.getElementById(id);
  canvas.width = canvas.offsetWidth || canvas.parentElement.offsetWidth;
  return canvas.getContext('2d');
}

function drawLineChart(canvasId, values, color) {
  const canvas = document.getElementById(canvasId);
  canvas.width = canvas.parentElement.offsetWidth;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const pad = { top: 24, right: 16, bottom: 28, left: 48 };
  const cW = W - pad.left - pad.right, cH = H - pad.top - pad.bottom;
  const max = Math.max(...values), min = Math.min(...values);
  const range = max - min || 1;

  ctx.clearRect(0, 0, W, H);

  // Grid lines
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (i / 4) * cH;
    ctx.beginPath();
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
    ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + cW, y); ctx.stroke();
    ctx.fillStyle = '#a0aec0'; ctx.font = '10px DM Mono';
    ctx.textAlign = 'right';
    ctx.fillText((max - i * range / 4).toFixed(1), pad.left - 6, y + 4);
  }

  const sx = i => pad.left + (i / (values.length - 1)) * cW;
  const sy = v => pad.top + (1 - (v - min) / range) * cH;

  // Fill
  const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + cH);
  grad.addColorStop(0, color + '30');
  grad.addColorStop(1, color + '00');
  ctx.beginPath();
  values.forEach((v, i) => i === 0 ? ctx.moveTo(sx(i), sy(v)) : ctx.lineTo(sx(i), sy(v)));
  ctx.lineTo(sx(values.length - 1), pad.top + cH);
  ctx.lineTo(sx(0), pad.top + cH);
  ctx.closePath(); ctx.fillStyle = grad; ctx.fill();

  // Line
  ctx.beginPath();
  values.forEach((v, i) => i === 0 ? ctx.moveTo(sx(i), sy(v)) : ctx.lineTo(sx(i), sy(v)));
  ctx.strokeStyle = color; ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round'; ctx.stroke();

  // X labels
  ctx.fillStyle = '#a0aec0'; ctx.font = '10px DM Mono'; ctx.textAlign = 'center';
  const step = Math.ceil(values.length / 6);
  values.forEach((_, i) => {
    if (i % step === 0) ctx.fillText(i + 1, sx(i), H - 6);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#718096'; ctx.font = '10px Nunito';
  ctx.fillText('Epoch →', pad.left + cW / 2, H - 6);
}

function drawBarChart(canvasId, labels, values, colors) {
  const canvas = document.getElementById(canvasId);
  canvas.width = canvas.parentElement.offsetWidth;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const pad = { top: 30, right: 20, bottom: 36, left: 16 };
  const cW = W - pad.left - pad.right, cH = H - pad.top - pad.bottom;
  const max = Math.max(...values) * 1.15;

  ctx.clearRect(0, 0, W, H);

  values.forEach((v, i) => {
    const slotW = cW / values.length;
    const bW = slotW * 0.55;
    const bX = pad.left + i * slotW + (slotW - bW) / 2;
    const bH = (v / max) * cH;
    const bY = pad.top + cH - bH;

    // Rounded top bar
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(bX, bY, bW, bH, [8, 8, 0, 0]) : ctx.rect(bX, bY, bW, bH);
    ctx.fillStyle = colors[i] + 'cc'; ctx.fill();
    ctx.strokeStyle = colors[i]; ctx.lineWidth = 2; ctx.stroke();

    // Value label
    ctx.fillStyle = colors[i];
    ctx.font = 'bold 13px Nunito'; ctx.textAlign = 'center';
    ctx.fillText(v, bX + bW / 2, bY - 8);

    // Category label
    ctx.fillStyle = '#718096';
    ctx.font = '11px Nunito';
    ctx.fillText(labels[i], bX + bW / 2, H - 10);
  });
}

function drawSimChart(canvasId, data) {
  const canvas = document.getElementById(canvasId);
  canvas.width = canvas.parentElement.offsetWidth;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const pad = { top: 12, right: 8, bottom: 8, left: 8 };
  const cW = W - pad.left - pad.right, cH = H - pad.top - pad.bottom;
  const bW = cW / 24;
  const colorMap = ['#16a34a', '#d97706', '#dc2626'];
  const alphaMap = ['cc', 'cc', 'cc'];

  ctx.clearRect(0, 0, W, H);

  data.forEach((d, i) => {
    const x = pad.left + i * bW;
    const c = colorMap[d.prediction];
    const intensity = d.confidence / 100;

    ctx.beginPath();
    ctx.roundRect
      ? ctx.roundRect(x + 2, pad.top, bW - 4, cH, 6)
      : ctx.rect(x + 2, pad.top, bW - 4, cH);
    ctx.fillStyle = c + '40'; ctx.fill();

    const fillH = cH * intensity;
    ctx.beginPath();
    ctx.roundRect
      ? ctx.roundRect(x + 2, pad.top + cH - fillH, bW - 4, fillH, 6)
      : ctx.rect(x + 2, pad.top + cH - fillH, bW - 4, fillH);
    ctx.fillStyle = c + 'cc'; ctx.fill();
  });

  // Hour labels below canvas
  const labelContainer = document.getElementById('hour-labels');
  labelContainer.innerHTML = '';
  data.forEach(d => {
    const span = document.createElement('span');
    span.textContent = d.hour % 3 === 0 ? `${String(d.hour).padStart(2,'0')}` : '';
    labelContainer.appendChild(span);
  });
}

function drawConfusionMatrix(data, labels) {
  const container = document.getElementById('confusion-matrix');
  container.innerHTML = '';

  const cells = [
    { cls: 'cm-cell header', text: '' },
    ...labels.map(l => ({ cls: 'cm-cell header', text: `→ ${l}` }))
  ];

  data.forEach((row, i) => {
    cells.push({ cls: 'cm-cell header', text: labels[i] });
    row.forEach((val, j) => {
      cells.push({ cls: `cm-cell${i === j ? ' correct' : ''}`, text: val });
    });
  });

  cells.forEach(item => {
    const div = document.createElement('div');
    div.className = item.cls;
    div.textContent = item.text;
    container.appendChild(div);
  });
}

// ── TRAIN ────────────────────────────────────────────────
document.getElementById('btn-train').addEventListener('click', async () => {
  const btn = document.getElementById('btn-train');
  btn.disabled = true; btn.textContent = '⏳ Training...';
  setStatus('Training model...', 'default');

  try {
    const res = await fetch(`${API}/train`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        epochs: parseInt(document.getElementById('epochs').value),
        lr: parseInt(document.getElementById('lr').value) / 1000
      })
    });
    const data = await res.json();

    // Show metrics
    document.getElementById('m-accuracy').textContent = data.accuracy + '%';
    const pc = {};
    data.per_class.forEach(c => pc[c.class] = c);
    document.getElementById('m-low').textContent = pc['Low'].f1 + '%';
    document.getElementById('m-med').textContent = pc['Medium'].f1 + '%';
    document.getElementById('m-heavy').textContent = pc['Heavy'].f1 + '%';

    document.getElementById('train-results').style.display = 'block';

    // Draw charts
    setTimeout(() => {
      const accs = data.training_history.map(h => h.accuracy);
      drawLineChart('canvas-training', accs, '#4f46e5');
      drawConfusionMatrix(data.confusion_matrix, data.class_names);
    }, 60);

    setStatus('Model trained ✓', 'success');
  } catch (e) {
    setStatus('Error: ' + e.message, 'error');
  } finally {
    btn.disabled = false; btn.textContent = '▶ Train Model';
  }
});

// ── PREDICT ──────────────────────────────────────────────
document.getElementById('btn-predict').addEventListener('click', async () => {
  try {
    const res = await fetch(`${API}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        vehicle_count: document.getElementById('f-vehicles').value,
        time_of_day: document.getElementById('f-time').value,
        weather: selectedWeather,
        signal_timing: document.getElementById('f-signal').value
      })
    });
    const data = await res.json();
    if (data.error) { setStatus(data.error, 'error'); return; }

    const resultDiv = document.getElementById('predict-result');
    resultDiv.style.display = 'block';

    const box = document.getElementById('prediction-box');
    box.className = 'prediction-box ' + data.label.toLowerCase();

    const emojis = { Low: '🟢', Medium: '🟡', Heavy: '🔴' };
    document.getElementById('pred-emoji').textContent = emojis[data.label];
    document.getElementById('pred-text').textContent = data.label.toUpperCase() + ' CONGESTION';

    const p = data.probabilities;
    const topConf = Math.max(p.Low, p.Medium, p.Heavy);
    document.getElementById('pred-conf').textContent = topConf + '%';

    document.getElementById('bar-low').style.width = p.Low + '%';
    document.getElementById('bar-med').style.width = p.Medium + '%';
    document.getElementById('bar-heavy').style.width = p.Heavy + '%';
    document.getElementById('pct-low').textContent = p.Low + '%';
    document.getElementById('pct-med').textContent = p.Medium + '%';
    document.getElementById('pct-heavy').textContent = p.Heavy + '%';

    setStatus('Prediction done ✓', 'success');
  } catch (e) {
    setStatus('Error: ' + e.message, 'error');
  }
});

// ── SIMULATE ─────────────────────────────────────────────
document.getElementById('btn-sim').addEventListener('click', async () => {
  try {
    setStatus('Running simulation...', 'default');
    const res = await fetch(`${API}/simulate`);
    const data = await res.json();
    if (data.error) { setStatus(data.error, 'error'); return; }

    document.getElementById('sim-results').style.display = 'block';
    setTimeout(() => drawSimChart('canvas-sim', data.simulation), 60);
    setStatus('Simulation complete ✓', 'success');
  } catch (e) {
    setStatus('Error: ' + e.message, 'error');
  }
});

// ── DATASET ──────────────────────────────────────────────
document.getElementById('btn-data').addEventListener('click', async () => {
  try {
    setStatus('Loading dataset...', 'default');
    const res = await fetch(`${API}/dataset-stats`);
    const data = await res.json();

    document.getElementById('data-results').style.display = 'block';

    setTimeout(() => {
      const dist = data.class_distribution;
      drawBarChart('canvas-dist',
        ['Low', 'Medium', 'Heavy'],
        [dist.Low, dist.Medium, dist.Heavy],
        ['#16a34a', '#d97706', '#dc2626']
      );

      const hourly = data.hourly_avg_congestion;
      const hours = Object.keys(hourly).map(Number).sort((a, b) => a - b);
      const vals = hours.map(h => parseFloat(hourly[h]));
      drawLineChart('canvas-hourly', vals, '#4f46e5');
    }, 60);

    setStatus('Stats loaded ✓', 'success');
  } catch (e) {
    setStatus('Error: ' + e.message, 'error');
  }
});

// Auto load dataset on start
window.addEventListener('load', () => {
  setTimeout(() => document.getElementById('btn-data').click(), 500);
});