import Dexie from 'dexie';

export const db = new Dexie('TakeAndKeepDB');
db.version(1).stores({
  printed_strips: '++id, imageData, createdAt, filter, customText'
});
