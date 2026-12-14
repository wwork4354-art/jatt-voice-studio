import type { EmotionId, LanguageId } from "../data/studioConfig";

export interface GeneratedAudioItem {
  id: string;
  text: string;
  language: LanguageId;
  personaId: string;
  personaName: string;
  personaRole: string;
  emotion: EmotionId;
  speed: number;
  pitch: number;
  durationSeconds: number;
  createdAt: number;
  audioBase64: string;
}

const DB_NAME = "awaz_studio_db";
const DB_VERSION = 1;
const STORE_NAME = "voiceovers";
const MAX_HISTORY_ITEMS = 30;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("createdAt", "createdAt", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadHistoryItems(): Promise<GeneratedAudioItem[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as GeneratedAudioItem[]).sort(
          (a, b) => b.createdAt - a.createdAt
        );
        resolve(items.slice(0, MAX_HISTORY_ITEMS));
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveHistoryItem(item: GeneratedAudioItem): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    const all = await loadHistoryItems();
    if (all.length > MAX_HISTORY_ITEMS) {
      const toDelete = all.slice(MAX_HISTORY_ITEMS);
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      for (const old of toDelete) {
        store.delete(old.id);
      }
    }
  } catch {
    // Graceful no-op when storage is restricted
  }
}

export async function deleteHistoryItem(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Graceful no-op
  }
}

export async function clearAllHistoryItems(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Graceful no-op
  }
}
