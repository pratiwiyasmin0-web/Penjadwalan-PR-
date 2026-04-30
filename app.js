// ─── Google Sheets API URL ───────────────────────────────────────────────────
// Ganti nilai di bawah ini dengan URL dari Google Apps Script deployment kamu
const SHEET_API_URL = 'https://script.google.com/macros/s/AKfycbzyyYbF0Ejk2WWCB5p_MIXESI2UQtBLe-jFvEEnC83nv032dswgTB0QzR-8FO7z2TKNyQ/exec';

// ─── State ───────────────────────────────────────────────────────────────────
let tasks = [];
let editIndex = null; // null = add mode, number = edit mode

// ─── Storage ─────────────────────────────────────────────────────────────────
function saveTasks() {
  try {
    localStorage.setItem('tasks', JSON.stringify(tasks));
  } catch (e) {
    // localStorage not available, keep in-memory only
  }
}

function loadTasks() {
  try {
    const raw = localStorage.getItem('tasks');
    tasks = raw ? JSON.parse(raw) : [];
  } catch (e) {
    tasks = [];
  }
}

// ─── Add / Edit ───────────────────────────────────────────────────────────────
function handleSubmit() {
  const name  = document.getElementById('input-name').value.trim();
  const date  = document.getElementById('input-date').value;
  const color = document.getElementById('input-color').value;

  // Validation
  if (!name && !date) {
    showValidation('Nama PR dan Tanggal tidak boleh kosong.');
    return;
  }
  if (!name) { showValidation('Nama PR tidak boleh kosong.'); return; }
  if (!date) { showValidation('Tanggal tidak boleh kosong.'); return; }

  document.getElementById('validation-msg').classList.add('hidden');

  if (editIndex !== null) {
    // Edit mode — update existing task
    tasks[editIndex] = { name, date, color };
    editIndex = null;
  } else {
    // Add mode — push new task
    addTask(name, date, color);
  }

  saveTasks();
  resetForm();
  renderTasks();
}

function addTask(name, date, color) {
  tasks.push({ name, date, color });
}

function deleteTask(index) {
  tasks.splice(index, 1);
  saveTasks();
  renderTasks();
}

function startEdit(index) {
  editIndex = index;
  const task = tasks[index];
  document.getElementById('input-name').value  = task.name;
  document.getElementById('input-date').value  = task.date;
  document.getElementById('input-color').value = task.color;
  document.getElementById('form-title').textContent  = '✏️ Edit Tugas';
  document.getElementById('btn-submit').textContent  = 'Simpan Perubahan';
  document.getElementById('btn-cancel').classList.remove('hidden');
  document.getElementById('input-name').focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function cancelEdit() {
  editIndex = null;
  resetForm();
}

function resetForm() {
  document.getElementById('input-name').value  = '';
  document.getElementById('input-date').value  = '';
  document.getElementById('input-color').value = '#3b82f6';
  document.getElementById('form-title').textContent = '➕ Tambah Tugas Baru';
  document.getElementById('btn-submit').textContent = 'Tambah Tugas';
  document.getElementById('btn-cancel').classList.add('hidden');
  document.getElementById('validation-msg').classList.add('hidden');
}

function showValidation(msg) {
  const el = document.getElementById('validation-msg');
  el.textContent = msg;
  el.classList.remove('hidden');
}

// ─── Render ───────────────────────────────────────────────────────────────────
function renderTasks() {
  const sortOrder   = document.getElementById('sort-select').value;
  const filterColor = document.getElementById('filter-select').value;

  // Build working copy with original index preserved
  let display = tasks.map((t, i) => ({ ...t, originalIndex: i }));

  // Filter by color
  if (filterColor !== 'all') {
    display = display.filter(t => t.color.toLowerCase() === filterColor.toLowerCase());
  }

  // Sort by date
  display.sort((a, b) => {
    if (sortOrder === 'asc') return a.date.localeCompare(b.date);
    return b.date.localeCompare(a.date);
  });

  const tbody = document.getElementById('task-tbody');
  const empty = document.getElementById('empty-state');

  if (display.length === 0) {
    tbody.innerHTML = '';
    empty.classList.remove('hidden');
  } else {
    empty.classList.add('hidden');
    tbody.innerHTML = display.map((task, i) => `
      <tr class="task-row border-b border-gray-50 fade-in">
        <td class="px-4 py-3 text-gray-400 font-mono text-xs">${i + 1}</td>
        <td class="px-4 py-3 font-medium text-gray-700">${escapeHtml(task.name)}</td>
        <td class="px-4 py-3 text-gray-500">${formatDate(task.date)}</td>
        <td class="px-4 py-3">
          <div class="flex items-center gap-2">
            <span class="inline-block w-6 h-6 rounded-md shadow-sm border border-gray-200"
              style="background-color: ${task.color}"></span>
            <span class="text-xs text-gray-400 font-mono">${task.color}</span>
          </div>
        </td>
        <td class="px-4 py-3">
          <div class="flex gap-1">
            <button onclick="startEdit(${task.originalIndex})"
              class="btn text-xs bg-amber-50 hover:bg-amber-100 text-amber-600 font-medium px-3 py-1.5 rounded-lg border border-amber-200">Edit</button>
            <button onclick="deleteTask(${task.originalIndex})"
              class="btn text-xs bg-red-50 hover:bg-red-100 text-red-500 font-medium px-3 py-1.5 rounded-lg border border-red-200">Hapus</button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  // Update task counter
  document.getElementById('task-count').textContent = `${display.length} dari ${tasks.length} tugas`;

  // Refresh filter dropdown
  updateFilterOptions();
}

function updateFilterOptions() {
  const select  = document.getElementById('filter-select');
  const current = select.value;

  // Collect unique colors from all tasks
  const uniqueColors = [...new Set(tasks.map(t => t.color))];

  // Rebuild dropdown
  select.innerHTML = '<option value="all">Semua</option>';
  uniqueColors.forEach(color => {
    const opt = document.createElement('option');
    opt.value       = color;
    opt.textContent = color;
    if (color === current) opt.selected = true;
    select.appendChild(opt);
  });

  // Fall back to "all" if selected color was removed
  if (current !== 'all' && !uniqueColors.includes(current)) {
    select.value = 'all';
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return '-';
  const [y, m, d] = dateStr.split('-');
  const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  return `${d} ${months[parseInt(m, 10) - 1]} ${y}`;
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─── Init ─────────────────────────────────────────────────────────────────────
loadTasks();
renderTasks();

// ─── Export CSV ──────────────────────────────────────────────────────────────
function exportCSV() {
  if (tasks.length === 0) {
    alert('Belum ada tugas untuk diexport.');
    return;
  }

  const header = ['No', 'Nama PR', 'Tanggal', 'Warna'];
  const rows   = tasks.map((t, i) => [i + 1, t.name, t.date, t.color]);
  const csv    = [header, ...rows]
    .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `tugas-pr-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Google Sheets Sync ───────────────────────────────────────────────────────
async function syncToSheet() {
  const btn = document.getElementById('btn-sync');
  btn.textContent = 'Menyimpan...';
  btn.disabled = true;

  try {
    const encoded = encodeURIComponent(JSON.stringify(tasks));
    const url = `${SHEET_API_URL}?action=sync&tasks=${encoded}`;
    // no-cors: bisa jalan dari file:// tanpa server
    await fetch(url, { method: 'GET', mode: 'no-cors' });
    btn.textContent = '✅ Terkirim!';
    setTimeout(() => {
      btn.textContent = '📊 Sync ke Sheets';
      btn.disabled = false;
    }, 2000);
  } catch (err) {
    console.error('Sync error:', err);
    btn.textContent = '❌ Gagal sync';
    setTimeout(() => {
      btn.textContent = '📊 Sync ke Sheets';
      btn.disabled = false;
    }, 2000);
  }
}

async function loadFromSheet() {
  const btn = document.getElementById('btn-load');
  btn.textContent = 'Memuat...';
  btn.disabled = true;

  try {
    const res  = await fetch(SHEET_API_URL);
    const data = await res.json();

    if (data.status === 'ok') {
      tasks = data.tasks.filter(t => t.name || t.date); // skip baris kosong
      saveTasks();
      renderTasks();
      btn.textContent = '✅ Dimuat!';
      setTimeout(() => {
        btn.textContent = '⬇️ Load dari Sheets';
        btn.disabled = false;
      }, 2000);
    } else {
      throw new Error('Gagal');
    }
  } catch (err) {
    btn.textContent = '❌ Gagal load';
    setTimeout(() => {
      btn.textContent = '⬇️ Load dari Sheets';
      btn.disabled = false;
    }, 2000);
  }
}
