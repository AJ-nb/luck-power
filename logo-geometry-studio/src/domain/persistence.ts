import { openDB } from 'idb'
import type { ProjectDocumentV1 } from './project'

const DB_NAME = 'formline-studio'
const STORE_NAME = 'projects'
const ACTIVE_KEY = 'active-project'

async function database() {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME)
    },
  })
}

export async function saveActiveProject(project: ProjectDocumentV1): Promise<void> {
  const db = await database()
  await db.put(STORE_NAME, project, ACTIVE_KEY)
}

export async function loadActiveProject(): Promise<ProjectDocumentV1 | undefined> {
  const db = await database()
  return db.get(STORE_NAME, ACTIVE_KEY)
}
