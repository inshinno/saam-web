import fs from 'fs'
import path from 'path'

import { Catalog, CatalogItem, CatalogList, matchHighlight } from './interface'

const catalogFilePath = path.resolve(
  path.dirname('.'),
  'database/catalog.json'
)

const getServerPath = (id: string, fileName: string): string => path.resolve(
  path.dirname('.'),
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

const listCatalog = (query?: string): CatalogList => (
  Object.entries(catalogData).flatMap(([id, catalog]) => (
    catalog.recycled === true || matchHighlight(catalog.name, query) === -1
      ? []
      : [{
          id,
          name: catalog.name,
          likes: catalog.likes
        }]
  ))
)

const getNewId = (): string => (
  `${Math.max(...(
    Object.keys(catalogData).map(it => parseInt(it))
      .filter(it => Number.isSafeInteger(it))
  )) + 1}`
)

export { catalog, getServerPath, saveCatalog, listCatalog, getNewId }
