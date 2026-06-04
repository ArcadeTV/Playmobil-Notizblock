// State
let entries = [];
let linkTemplates = [];
let currentEditId = null;
let currentTemplateId = null;

// DOM Elements
const viewMain = document.getElementById('view-main');
const viewSettings = document.getElementById('view-settings');
const entriesBody = document.getElementById('entries-body');
const emptyState = document.getElementById('empty-state');
const entriesTable = document.getElementById('entries-table');
const searchInput = document.getElementById('search-input');
const templatesList = document.getElementById('templates-list');

// Modals
const editModal = document.getElementById('edit-modal');
const templateModal = document.getElementById('template-modal');
const sheetsModal = document.getElementById('sheets-modal');

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await loadData();
  renderEntries();
  setupEventListeners();
});

async function loadData() {
  entries = await browser.runtime.sendMessage({ action: 'getEntries' });
  linkTemplates = await browser.runtime.sendMessage({ action: 'getLinkTemplates' });
}

function setupEventListeners() {
  // Header buttons
  document.getElementById('btn-settings').addEventListener('click', showSettings);
  document.getElementById('btn-export-csv').addEventListener('click', exportCSV);
  document.getElementById('btn-google-sheets').addEventListener('click', () => sheetsModal.classList.remove('hidden'));
  
  // Settings view
  document.getElementById('btn-back').addEventListener('click', showMain);
  document.getElementById('btn-add-template').addEventListener('click', () => openTemplateModal());
  
  // Search
  searchInput.addEventListener('input', renderEntries);
  
  // Event delegation for dynamic buttons
  document.addEventListener('click', handleDynamicClick);
  
  // Edit modal
  document.getElementById('btn-cancel-edit').addEventListener('click', () => editModal.classList.add('hidden'));
  document.getElementById('btn-save-edit').addEventListener('click', saveEdit);
  
  // Template modal
  document.getElementById('btn-cancel-template').addEventListener('click', () => templateModal.classList.add('hidden'));
  document.getElementById('btn-save-template').addEventListener('click', saveTemplate);
  
  // Sheets modal
  document.getElementById('btn-cancel-sheets').addEventListener('click', () => sheetsModal.classList.add('hidden'));
  document.getElementById('btn-copy-sheets').addEventListener('click', copyToClipboardForSheets);
}

function renderEntries() {
  const searchTerm = searchInput.value.toLowerCase();
  const filtered = entries.filter(e => 
    e.partNumber.includes(searchTerm) ||
    (e.name && e.name.toLowerCase().includes(searchTerm)) ||
    (e.notes && e.notes.toLowerCase().includes(searchTerm))
  );
  
  if (filtered.length === 0) {
    entriesTable.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }
  
  entriesTable.classList.remove('hidden');
  emptyState.classList.add('hidden');
  
  entriesBody.innerHTML = filtered.map(entry => `
    <tr data-id="${entry.id}">
      <td><span class="part-number">${entry.partNumber}</span></td>
      <td class="entry-name" title="${escapeHtml(entry.name || '')}">${escapeHtml(entry.name || '-')}</td>
      <td class="entry-notes" title="${escapeHtml(entry.notes || '')}">${escapeHtml(entry.notes || '-')}</td>
      <td>
        <div class="link-icons">
          ${linkTemplates.map(t => `
            <a href="${t.urlTemplate.replace('{partNumber}', entry.partNumber)}" 
               target="_blank" 
               class="link-icon" 
               title="${escapeHtml(t.name)}">
              ${t.icon}
            </a>
          `).join('')}
          ${entry.urls && entry.urls.length > 0 ? `
            <a href="${entry.urls[0]}" target="_blank" class="link-icon" title="Original-Quelle">📄</a>
          ` : ''}
        </div>
      </td>
      <td>
        <div class="action-btns">
          <button class="action-btn edit" data-action="edit" data-id="${entry.id}" title="Bearbeiten">✏️</button>
          <button class="action-btn delete" data-action="delete" data-id="${entry.id}" title="Löschen">🗑️</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function showSettings() {
  viewMain.classList.add('hidden');
  viewSettings.classList.remove('hidden');
  renderTemplates();
}

function showMain() {
  viewSettings.classList.add('hidden');
  viewMain.classList.remove('hidden');
}

function renderTemplates() {
  templatesList.innerHTML = linkTemplates.map(t => `
    <div class="template-item" data-id="${t.id}">
      <span class="template-icon">${t.icon}</span>
      <div class="template-info">
        <div class="template-name">${escapeHtml(t.name)}</div>
        <div class="template-url">${escapeHtml(t.urlTemplate)}</div>
      </div>
      <div class="template-actions">
        <button class="action-btn" data-action="edit-template" data-id="${t.id}" title="Bearbeiten">✏️</button>
        <button class="action-btn delete" data-action="delete-template" data-id="${t.id}" title="Löschen">🗑️</button>
      </div>
    </div>
  `).join('');
}

// Edit Entry Modal
function openEditModal(id) {
  const entry = entries.find(e => e.id === id);
  if (!entry) return;
  
  currentEditId = id;
  document.getElementById('edit-id').value = id;
  document.getElementById('edit-partnumber').value = entry.partNumber;
  document.getElementById('edit-name').value = entry.name || '';
  document.getElementById('edit-notes').value = entry.notes || '';
  
  const urlsContainer = document.getElementById('edit-urls');
  urlsContainer.innerHTML = (entry.urls || []).map(url => 
    `<a href="${escapeHtml(url)}" target="_blank">${escapeHtml(url)}</a>`
  ).join('');
  
  editModal.classList.remove('hidden');
};

async function saveEdit() {
  const id = currentEditId;
  const entry = entries.find(e => e.id === id);
  if (!entry) return;
  
  entry.name = document.getElementById('edit-name').value.trim();
  entry.notes = document.getElementById('edit-notes').value.trim();
  entry.updatedAt = new Date().toISOString();
  
  await browser.runtime.sendMessage({ action: 'saveEntries', entries });
  editModal.classList.add('hidden');
  renderEntries();
}

async function deleteEntry(id) {
  if (!confirm('Eintrag wirklich löschen?')) return;
  
  const result = await browser.runtime.sendMessage({ action: 'deleteEntry', id });
  entries = result.entries;
  renderEntries();
};

// Template Modal
function openTemplateModal(id = null) {
  currentTemplateId = id;
  const template = id ? linkTemplates.find(t => t.id === id) : null;
  
  document.getElementById('template-modal-title').textContent = id ? 'Vorlage bearbeiten' : 'Neue Vorlage';
  document.getElementById('template-id').value = id || '';
  document.getElementById('template-name').value = template?.name || '';
  document.getElementById('template-icon').value = template?.icon || '🔗';
  document.getElementById('template-url').value = template?.urlTemplate || '';
  
  templateModal.classList.remove('hidden');
};

async function saveTemplate() {
  const id = currentTemplateId || Date.now().toString();
  const name = document.getElementById('template-name').value.trim();
  const icon = document.getElementById('template-icon').value.trim() || '🔗';
  const urlTemplate = document.getElementById('template-url').value.trim();
  
  if (!name || !urlTemplate) {
    alert('Bitte Name und URL-Vorlage ausfüllen.');
    return;
  }
  
  if (currentTemplateId) {
    const template = linkTemplates.find(t => t.id === currentTemplateId);
    if (template) {
      template.name = name;
      template.icon = icon;
      template.urlTemplate = urlTemplate;
    }
  } else {
    linkTemplates.push({ id, name, icon, urlTemplate });
  }
  
  await browser.runtime.sendMessage({ action: 'saveLinkTemplates', templates: linkTemplates });
  templateModal.classList.add('hidden');
  renderTemplates();
}

async function deleteTemplate(id) {
  if (!confirm('Vorlage wirklich löschen?')) return;
  
  linkTemplates = linkTemplates.filter(t => t.id !== id);
  await browser.runtime.sendMessage({ action: 'saveLinkTemplates', templates: linkTemplates });
  renderTemplates();
}

// Event delegation handler
function handleDynamicClick(e) {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  
  const action = btn.dataset.action;
  const id = btn.dataset.id;
  
  switch (action) {
    case 'edit':
      openEditModal(id);
      break;
    case 'delete':
      deleteEntry(id);
      break;
    case 'edit-template':
      openTemplateModal(id);
      break;
    case 'delete-template':
      deleteTemplate(id);
      break;
  }
}

// Export Functions
function exportCSV() {
  if (entries.length === 0) {
    alert('Keine Einträge zum Exportieren.');
    return;
  }
  
  const headers = ['Produktnummer', 'Name', 'Notizen', 'Quell-URLs', 'Erstellt', 'Aktualisiert'];
  const rows = entries.map(e => [
    e.partNumber,
    e.name || '',
    e.notes || '',
    (e.urls || []).join(' | '),
    e.createdAt || '',
    e.updatedAt || ''
  ]);
  
  const csvContent = [headers, ...rows]
    .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  
  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `playmobil-ersatzteile-${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  
  URL.revokeObjectURL(url);
}

async function copyToClipboardForSheets() {
  if (entries.length === 0) {
    alert('Keine Einträge zum Exportieren.');
    return;
  }
  
  const headers = ['Produktnummer', 'Name', 'Notizen', 'Quell-URLs'];
  const rows = entries.map(e => [
    e.partNumber,
    e.name || '',
    e.notes || '',
    (e.urls || []).join(' | ')
  ]);
  
  const tsvContent = [headers, ...rows]
    .map(row => row.join('\t'))
    .join('\n');
  
  try {
    await navigator.clipboard.writeText(tsvContent);
    alert('Daten in Zwischenablage kopiert! Du kannst sie jetzt in Google Sheets einfügen.');
    sheetsModal.classList.add('hidden');
  } catch (err) {
    alert('Fehler beim Kopieren: ' + err.message);
  }
}
