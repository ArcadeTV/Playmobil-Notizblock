let linkTemplates = [];

document.addEventListener('DOMContentLoaded', async () => {
  await loadTemplates();
  renderTemplates();
  setupEventListeners();
});

async function loadTemplates() {
  const data = await browser.storage.local.get('linkTemplates');
  linkTemplates = data.linkTemplates || [];
}

function setupEventListeners() {
  document.getElementById('btn-add').addEventListener('click', addTemplate);
  document.getElementById('btn-export-all').addEventListener('click', exportAllData);
  document.getElementById('btn-clear-all').addEventListener('click', clearAllEntries);
}

function renderTemplates() {
  const container = document.getElementById('templates-list');
  container.textContent = '';
  
  if (linkTemplates.length === 0) {
    const p = document.createElement('p');
    p.style.cssText = 'color: #666; padding: 20px 0;';
    p.textContent = 'Keine Vorlagen vorhanden.';
    container.appendChild(p);
    return;
  }
  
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
    
    const btnDelete = document.createElement('button');
    btnDelete.className = 'btn btn-danger';
    btnDelete.textContent = 'Löschen';
    btnDelete.dataset.id = t.id;
    btnDelete.addEventListener('click', () => deleteTemplate(t.id));
    div.appendChild(btnDelete);
    
    container.appendChild(div);
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

async function addTemplate() {
  const icon = document.getElementById('new-icon').value.trim() || '🔗';
  const name = document.getElementById('new-name').value.trim();
  const urlTemplate = document.getElementById('new-url').value.trim();
  
  if (!name || !urlTemplate) {
    showStatus('Bitte Name und URL-Vorlage ausfüllen.', 'error');
    return;
  }
  
  linkTemplates.push({
    id: Date.now().toString(),
    name,
    icon,
    urlTemplate
  });
  
  await browser.storage.local.set({ linkTemplates });
  
  // Felder leeren
  document.getElementById('new-icon').value = '';
  document.getElementById('new-name').value = '';
  document.getElementById('new-url').value = '';
  
  renderTemplates();
  showStatus('Vorlage hinzugefügt!', 'success');
}

async function deleteTemplate(id) {
  if (!confirm('Vorlage wirklich löschen?')) return;
  
  linkTemplates = linkTemplates.filter(t => t.id !== id);
  await browser.storage.local.set({ linkTemplates });
  renderTemplates();
  showStatus('Vorlage gelöscht.', 'success');
};

async function exportAllData() {
  const data = await browser.storage.local.get(null);
  
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `playmobil-notizblock-backup-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  
  URL.revokeObjectURL(url);
  showStatus('Daten exportiert!', 'success');
}

async function clearAllEntries() {
  if (!confirm('Wirklich ALLE Einträge löschen? Diese Aktion kann nicht rückgängig gemacht werden!')) return;
  if (!confirm('Bist du sicher? Alle Produktnummern werden gelöscht!')) return;
  
  await browser.storage.local.set({ partEntries: [] });
  showStatus('Alle Einträge gelöscht.', 'success');
}

function showStatus(message, type) {
  const status = document.getElementById('status');
  status.textContent = message;
  status.className = type;
  
  setTimeout(() => {
    status.className = '';
  }, 3000);
}
