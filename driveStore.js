export const DRIVE_FILE_NAME = "listappdo-data.json";

export async function buscarArchivoDrive(accessToken) {
  const q = encodeURIComponent(
    `name = '${DRIVE_FILE_NAME}' and mimeType = 'application/json' and trashed = false`
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&spaces=drive&fields=files(id,name)`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) throw new Error(`Error buscando en Drive (${res.status})`);
  const data = await res.json();
  return data.files?.[0] || null;
}

export async function crearArchivoDrive(accessToken) {
  const metadata = { name: DRIVE_FILE_NAME, mimeType: "application/json" };
  const payload = { version: 1, items: [] };

  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
  form.append("file", new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));

  const res = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name",
    {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    }
  );
  if (!res.ok) throw new Error(`Error creando en Drive (${res.status})`);
  return res.json();
}

export async function leerArchivoDrive(accessToken, fileId) {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) throw new Error(`Error leyendo en Drive (${res.status})`);
  return res.json();
}

export async function guardarArchivoDrive(accessToken, fileId, payload) {
  const res = await fetch(
    `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=media`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload, null, 2),
    }
  );
  if (!res.ok) throw new Error(`Error guardando en Drive (${res.status})`);
  return res.json();
}