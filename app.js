// ===== Constants =====
const MAX_USES = 30;
const WARNING_THRESHOLD = 25; // Show warning at 25 uses

// ===== State =====
let count = 0;
let history = [];

// ===== DOM Elements =====
const counterValue = document.getElementById('counterValue');
const progressFill = document.getElementById('progressFill');
const progressBar = document.getElementById('progressBar');
const counterCard = document.querySelector('.counter-card');
const alertBanner = document.getElementById('alertBanner');
const alertText = document.getElementById('alertText');
const alertIcon = document.getElementById('alertIcon');
const statusMessage = document.getElementById('statusMessage');
const historyList = document.getElementById('historyList');
const btnAdd = document.getElementById('btnAdd');
const resetModal = document.getElementById('resetModal');

// ===== Ring circumference =====
const RING_CIRCUMFERENCE = 2 * Math.PI * 88; // radius = 88

// ===== Initialize =====
function init() {
    loadData();
    updateUI();
}

// ===== Local Storage =====
function saveData() {
    const data = {
        count: count,
        history: history
    };
    try {
        localStorage.setItem('lensTracker', JSON.stringify(data));
    } catch (e) {
        console.warn('Could not save to localStorage:', e);
    }
}

function loadData() {
    try {
        const saved = localStorage.getItem('lensTracker');
        if (saved) {
            const data = JSON.parse(saved);
            count = data.count || 0;
            history = data.history || [];
        }
    } catch (e) {
        console.warn('Could not load from localStorage:', e);
        count = 0;
        history = [];
    }
}

// ===== Core Actions =====
function addUse() {
    if (count >= MAX_USES) {
        // Shake the button to indicate max reached
        btnAdd.classList.add('maxed');
        setTimeout(() => btnAdd.classList.remove('maxed'), 600);

        // Vibrate if available
        if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
        return;
    }

    count++;

    // Add to history
    const entry = {
        action: 'uso',
        count: count,
        date: new Date().toISOString()
    };
    history.unshift(entry);

    // Keep only last 50 entries
    if (history.length > 50) history = history.slice(0, 50);

    saveData();
    updateUI();

    // Animate counter bump
    counterValue.classList.add('bump');
    setTimeout(() => counterValue.classList.remove('bump'), 400);

    // Haptic feedback
    if (navigator.vibrate) navigator.vibrate(30);
}

function undoUse() {
    if (count <= 0) return;

    count--;

    const entry = {
        action: 'deshacer',
        count: count,
        date: new Date().toISOString()
    };
    history.unshift(entry);
    if (history.length > 50) history = history.slice(0, 50);

    saveData();
    updateUI();

    if (navigator.vibrate) navigator.vibrate(20);
}

function confirmReset() {
    resetModal.classList.remove('hidden');
}

function closeModal() {
    resetModal.classList.add('hidden');
}

function resetCounter() {
    const entry = {
        action: 'reinicio',
        count: 0,
        date: new Date().toISOString()
    };

    count = 0;
    history.unshift(entry);
    if (history.length > 50) history = history.slice(0, 50);

    saveData();
    updateUI();
    closeModal();

    if (navigator.vibrate) navigator.vibrate([50, 30, 50]);
}

// ===== UI Update =====
function updateUI() {
    // Counter value
    counterValue.textContent = count;

    // Progress ring
    const progress = count / MAX_USES;
    const offset = RING_CIRCUMFERENCE * (1 - progress);
    progressFill.style.strokeDasharray = RING_CIRCUMFERENCE;
    progressFill.style.strokeDashoffset = offset;

    // Progress bar
    progressBar.style.width = `${(count / MAX_USES) * 100}%`;

    // State classes
    counterCard.classList.remove('state-warning', 'state-danger');

    if (count >= MAX_USES) {
        // DANGER: reached 30!
        counterCard.classList.add('state-danger');
        showAlert('danger', '🚨', '¡Ya llegaste a 30 usos! Es hora de cambiar tus lentes de contacto.');
        statusMessage.textContent = '¡Cambia tus lentes ahora!';
        btnAdd.querySelector('.btn-icon').textContent = '⛔';
    } else if (count >= WARNING_THRESHOLD) {
        // WARNING: approaching 30
        counterCard.classList.add('state-warning');
        const remaining = MAX_USES - count;
        showAlert('warning', '⚠️', `Te quedan ${remaining} uso${remaining === 1 ? '' : 's'} antes de cambiar tus lentes.`);
        statusMessage.textContent = `¡Atención! Te quedan ${remaining} uso${remaining === 1 ? '' : 's'}`;
        btnAdd.querySelector('.btn-icon').textContent = '＋';
    } else if (count === 0) {
        hideAlert();
        statusMessage.textContent = '¡Tus lentes están nuevos!';
        btnAdd.querySelector('.btn-icon').textContent = '＋';
    } else {
        hideAlert();
        const remaining = MAX_USES - count;
        statusMessage.textContent = `${remaining} usos restantes`;
        btnAdd.querySelector('.btn-icon').textContent = '＋';
    }

    // Update history
    renderHistory();
}

// ===== Alert Banner =====
function showAlert(type, icon, text) {
    alertBanner.classList.remove('hidden', 'warning', 'danger');
    alertBanner.classList.add(type);
    alertIcon.textContent = icon;
    alertText.textContent = text;
}

function hideAlert() {
    alertBanner.classList.add('hidden');
}

// ===== History Rendering =====
function renderHistory() {
    if (history.length === 0) {
        historyList.innerHTML = '<p class="history-empty">Sin registros aún</p>';
        return;
    }

    const actionLabels = {
        'uso': '👁️ Uso registrado',
        'deshacer': '↩ Uso deshecho',
        'reinicio': '🔄 Lentes nuevos'
    };

    const actionColors = {
        'uso': 'var(--accent-cyan)',
        'deshacer': 'var(--text-muted)',
        'reinicio': 'var(--accent-green)'
    };

    // Show only last 10 entries in the UI
    const displayEntries = history.slice(0, 10);

    historyList.innerHTML = displayEntries.map(entry => {
        const date = formatDate(new Date(entry.date));
        const label = actionLabels[entry.action] || entry.action;
        const color = actionColors[entry.action] || 'var(--accent-cyan)';

        return `
            <div class="history-item">
                <div class="history-item-info">
                    <span class="history-item-action">${label}</span>
                    <span class="history-item-date">${date}</span>
                </div>
                <span class="history-item-count" style="color: ${color}">${entry.count}</span>
            </div>
        `;
    }).join('');
}

function formatDate(date) {
    const now = new Date();
    return date.toLocaleDateString('es', {
        day: 'numeric',
        month: 'short',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
}

// ===== Initialize on load =====
document.addEventListener('DOMContentLoaded', init);
