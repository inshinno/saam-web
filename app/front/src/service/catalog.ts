import fs from 'fs'
import path from 'path'

import { Catalog, CatalogItem, CatalogList } from './responses'

const catalogFilePath = path.resolve(
  path.dirname(require?.main?.filename ?? '.'),
  'database/catalog.json'
)

const getServerPath = (id: string, fileName: string): string => path.resolve(
  path.dirname(require?.main?.filename ?? '.'),
  `database/${encodeURIComponent(id)}/`,
  `./${fileName}`
)

let catalogData: Catalog = JSON.parse(fs.readFileSync(catalogFilePath).toString())
let reloadTask: NodeJS.Timeout | undefined

fs.watch(catalogFilePath, { persistent: false }, () => {
  if (reloadTask != null) clearTimeout(reloadTask)
  reloadTask = setTimeout(() => {
    catalogData = JSON.parse(fs.readFileSync(catalogFilePath).toString())
    reloadTask = undefined
  }, 500)
})

const catalog = (id?: string): CatalogItem | undefined => (
  id == null || catalogData[id]?.recycled === true ? undefined : catalogData[id]
)

const saveCatalog = (id: string, newRecords: Partial<CatalogItem>): void => {
  catalogData[id] = { ...catalogData[id], ...newRecords }
  fs.writeFileSync(catalogFilePath, JSON.stringify(catalogData, null, 4))
}

const listCatalog = (): CatalogList => {
  return Object.entries(catalogData).flatMap(([id, catalog]) => (
    catalog.recycled === true
      ? []
      : [{
          id,
          name: catalog.name,
          likes: catalog.likes
        }]
  ))
}

export { catalog, getServerPath, saveCatalog, listCatalog }
