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
  displayVersion();
});

function displayVersion() {
  const manifest = browser.runtime.getManifest();
  const versionFooter = document.getElementById('version-footer');
  if (versionFooter) {
    versionFooter.textContent = `v${manifest.version}`;
  }
}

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
  
  entriesBody.textContent = '';
  filtered.forEach(entry => {
    const tr = document.createElement('tr');
    tr.dataset.id = entry.id;
    
    // Part number cell
    const tdNum = document.createElement('td');
    const spanNum = document.createElement('span');
    spanNum.className = 'part-number';
    spanNum.textContent = entry.partNumber;
    tdNum.appendChild(spanNum);
    tr.appendChild(tdNum);
    
    // Name cell
    const tdName = document.createElement('td');
    tdName.className = 'entry-name';
    tdName.title = entry.name || '';
    tdName.textContent = entry.name || '-';
    tr.appendChild(tdName);
    
    // Notes cell
    const tdNotes = document.createElement('td');
    tdNotes.className = 'entry-notes';
    tdNotes.title = entry.notes || '';
    tdNotes.textContent = entry.notes || '-';
    tr.appendChild(tdNotes);
    
    // Links cell
    const tdLinks = document.createElement('td');
    const divLinks = document.createElement('div');
    divLinks.className = 'link-icons';
    linkTemplates.forEach(t => {
      const a = document.createElement('a');
      a.href = t.urlTemplate.replace('{partNumber}', entry.partNumber);
      a.target = '_blank';
      a.className = 'link-icon';
      a.title = t.name;
      a.textContent = t.icon;
      divLinks.appendChild(a);
    });
    if (entry.urls && entry.urls.length > 0) {
      const aOrig = document.createElement('a');
      aOrig.href = entry.urls[0];
      aOrig.target = '_blank';
      aOrig.className = 'link-icon';
      aOrig.title = 'Original-Quelle';
      aOrig.textContent = '📄';
      divLinks.appendChild(aOrig);
    }
    tdLinks.appendChild(divLinks);
    tr.appendChild(tdLinks);
    
    // Actions cell
    const tdActions = document.createElement('td');
    const divActions = document.createElement('div');
    divActions.className = 'action-btns';
    const btnEdit = document.createElement('button');
    btnEdit.className = 'action-btn edit';
    btnEdit.dataset.action = 'edit';
    btnEdit.dataset.id = entry.id;
    btnEdit.title = 'Bearbeiten';
    btnEdit.textContent = '✏️';
    divActions.appendChild(btnEdit);
    const btnDelete = document.createElement('button');
    btnDelete.className = 'action-btn delete';
    btnDelete.dataset.action = 'delete';
    btnDelete.dataset.id = entry.id;
    btnDelete.title = 'Löschen';
    btnDelete.textContent = '🗑️';
    divActions.appendChild(btnDelete);
    tdActions.appendChild(divActions);
    tr.appendChild(tdActions);
    
    entriesBody.appendChild(tr);
  });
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
  templatesList.textContent = '';
  linkTemplates.forEach(t => {
    const div = document.createElement('div');
    div.className = 'template-item';
    div.dataset.id = t.id;
    
    const spanIcon = document.createElement('span');
    spanIcon.className = 'template-icon';
    spanIcon.textContent = t.icon;
    div.appendChild(spanIcon);
    
    const divInfo = document.createElement('div');
    divInfo.className = 'template-info';
    const divName = document.createElement('div');
    divName.className = 'template-name';
    divName.textContent = t.name;
    divInfo.appendChild(divName);
    const divUrl = document.createElement('div');
    divUrl.className = 'template-url';
    divUrl.textContent = t.urlTemplate;
    divInfo.appendChild(divUrl);
    div.appendChild(divInfo);
    
    const divActions = document.createElement('div');
    divActions.className = 'template-actions';
    const btnEdit = document.createElement('button');
    btnEdit.className = 'action-btn';
    btnEdit.dataset.action = 'edit-template';
    btnEdit.dataset.id = t.id;
    btnEdit.title = 'Bearbeiten';
    btnEdit.textContent = '✏️';
    divActions.appendChild(btnEdit);
    const btnDelete = document.createElement('button');
    btnDelete.className = 'action-btn delete';
    btnDelete.dataset.action = 'delete-template';
    btnDelete.dataset.id = t.id;
    btnDelete.title = 'Löschen';
    btnDelete.textContent = '🗑️';
    divActions.appendChild(btnDelete);
    div.appendChild(divActions);
    
    templatesList.appendChild(div);
  });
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
  urlsContainer.textContent = '';
  (entry.urls || []).forEach(url => {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.textContent = url;
    urlsContainer.appendChild(a);
  });
  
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
