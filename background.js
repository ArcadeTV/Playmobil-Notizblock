// Kontextmenü erstellen beim Laden der Extension
browser.contextMenus.create({
  id: "save-part-number",
  title: "Produktnummer speichern",
  contexts: ["selection"]
});

// Produktnummer normalisieren (alle Nicht-Ziffern entfernen)
function normalizePartNumber(text) {
  return text.replace(/\D/g, '');
}

// === PlaymoDB Lookup ===
function htmlToText(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return doc.body?.textContent ?? "";
}

function extractGermanName(html) {
  const text = htmlToText(html);
  // Suche nach "German Name: XYZ" im Text
  const match = text.match(/German\s*Name:\s*([^\r\n]+)/i);
  if (match) {
    return match[1].replace(/\s+/g, " ").trim();
  }
  // Alternativ: Suche nach dem deutschen Suchlink (lang=de)
  const linkMatch = html.match(/textsearch\.pl\?text=([^;]+);lang=de/);
  if (linkMatch) {
    return decodeURIComponent(linkMatch[1]).replace(/\+/g, " ");
  }
  return null;
}

async function lookupGermanPartName(partnum) {
  console.log('lookupGermanPartName called with:', partnum);
  if (!/^\d{6,8}$/.test(partnum)) {
    console.log('Invalid partnum format');
    return null;
  }
  
  try {
    const url = `https://playmodb.org/cgi-bin/showpart.pl?partnum=${encodeURIComponent(partnum)}`;
    console.log('Fetching:', url);
    const response = await fetch(url);
    console.log('Response status:', response.status);
    if (!response.ok) return null;
    
    const html = await response.text();
    console.log('HTML length:', html.length);
    const name = extractGermanName(html);
    console.log('Extracted name:', name);
    return name;
  } catch (e) {
    console.error('PlaymoDB lookup failed:', e);
    return null;
  }
}

// Eintrag speichern
async function savePartEntry(partNumber, url, selectedText) {
  const data = await browser.storage.local.get('partEntries');
  const entries = data.partEntries || [];
  
  // Prüfen ob Produktnummer bereits existiert
  const existingIndex = entries.findIndex(e => e.partNumber === partNumber);
  
  if (existingIndex >= 0) {
    // Aktualisiere bestehenden Eintrag (URL hinzufügen falls neu)
    if (!entries[existingIndex].urls.includes(url)) {
      entries[existingIndex].urls.push(url);
    }
    entries[existingIndex].updatedAt = new Date().toISOString();
  } else {
    // Neuen Eintrag erstellen - Name wird von PlaymoDB geholt
    const nameDe = await lookupGermanPartName(partNumber);
    
    entries.push({
      id: Date.now().toString(),
      partNumber: partNumber,
      originalText: selectedText,
      urls: [url],
      name: nameDe || '',
      notes: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  }
  
  await browser.storage.local.set({ partEntries: entries });
  return entries;
}

// Standard Link-Templates initialisieren
async function initDefaultLinkTemplates() {
  const data = await browser.storage.local.get('linkTemplates');
  if (!data.linkTemplates || data.linkTemplates.length === 0) {
    const defaultTemplates = [
      {
        id: '1',
        name: 'PlaymoDB',
        icon: '🔍',
        urlTemplate: 'https://playmodb.org/cgi-bin/showpart.pl?partnum={partNumber}'
      },
      {
        id: '2',
        name: 'Playmobil Shop',
        icon: '🛒',
        urlTemplate: 'https://www.playmobil.de/ersatzteilservice/beschreibung/{partNumber}.html'
      },
      {
        id: '3',
        name: 'eBay Suche',
        icon: '📦',
        urlTemplate: 'https://www.ebay.de/sch/i.html?_nkw=playmobil+{partNumber}'
      }
    ];
    await browser.storage.local.set({ linkTemplates: defaultTemplates });
  }
}

// Kontextmenü-Klick Handler
browser.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "save-part-number" && info.selectionText) {
    const selectedText = info.selectionText.trim();
    const partNumber = normalizePartNumber(selectedText);
    
    if (partNumber.length >= 6) {
      await savePartEntry(partNumber, tab.url, selectedText);
      
      // Benachrichtigung anzeigen
      browser.tabs.sendMessage(tab.id, {
        action: 'showNotification',
        message: `Produktnummer ${partNumber} gespeichert!`
      }).catch(() => {
        // Content script nicht geladen - ignorieren
      });
    } else {
      browser.tabs.sendMessage(tab.id, {
        action: 'showNotification',
        message: 'Keine gültige Produktnummer gefunden (min. 6 Ziffern)',
        isError: true
      }).catch(() => {});
    }
  }
});

// Initialisierung
initDefaultLinkTemplates();

// Message Handler für Popup-Kommunikation
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getEntries') {
    browser.storage.local.get('partEntries').then(data => {
      sendResponse(data.partEntries || []);
    });
    return true;
  }
  
  if (message.action === 'getLinkTemplates') {
    browser.storage.local.get('linkTemplates').then(data => {
      sendResponse(data.linkTemplates || []);
    });
    return true;
  }
  
  if (message.action === 'saveEntries') {
    browser.storage.local.set({ partEntries: message.entries }).then(() => {
      sendResponse({ success: true });
    });
    return true;
  }
  
  if (message.action === 'saveLinkTemplates') {
    browser.storage.local.set({ linkTemplates: message.templates }).then(() => {
      sendResponse({ success: true });
    });
    return true;
  }
  
  if (message.action === 'deleteEntry') {
    browser.storage.local.get('partEntries').then(data => {
      const entries = (data.partEntries || []).filter(e => e.id !== message.id);
      browser.storage.local.set({ partEntries: entries }).then(() => {
        sendResponse({ success: true, entries });
      });
    });
    return true;
  }
});
