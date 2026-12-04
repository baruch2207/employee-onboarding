/**
 * Receives signed onboarding PDFs from the signing page and saves them
 * to Google Drive: "מסמכי קליטה/<staff number>/<file>.pdf".
 * Deploy as a Web app: Execute as "Me", access "Anyone".
 */
const ROOT_FOLDER = 'מסמכי קליטה';
const MAX_FILES = 12;
const MAX_BYTES = 5 * 1024 * 1024;

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (!/^\d{1,12}$/.test(String(data.n)) || !Array.isArray(data.files) ||
        !data.files.length || data.files.length > MAX_FILES) {
      throw new Error('bad request');
    }
    const folder = child_(root_(), String(data.n));
    data.files.forEach(function (f) {
      const name = String(f.name).replace(/[\\/:*?"<>|]/g, '_').slice(0, 150);
      if (!/\.pdf$/i.test(name)) throw new Error('only PDF files');
      const bytes = Utilities.base64Decode(String(f.b64));
      if (bytes.length > MAX_BYTES) throw new Error('file too large');
      folder.createFile(Utilities.newBlob(bytes, 'application/pdf', name));
    });
    return json_({ ok: true, count: data.files.length });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function doGet() {
  return json_({ ok: true, service: 'onboarding-upload' });
}

function root_() {
  const it = DriveApp.getFoldersByName(ROOT_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(ROOT_FOLDER);
}

function child_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
