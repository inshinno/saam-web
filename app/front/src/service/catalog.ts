import fs from 'fs'
import path from 'path'

import { CatalogItem } from './responses'

const catalogPathOnDisk = path.resolve(
  path.dirname(require?.main?.filename ?? '.'),
  'database/catalog.json'
)

const getServerPath = (id: string, fileName: string): string => path.resolve(
  path.dirname(require?.main?.filename ?? '.'),
  `database/${encodeURIComponent(id)}/`,
  `./${fileName}`
)

let catalogData = JSON.parse(fs.readFileSync(catalogPathOnDisk).toString())
let changeLoadTask: NodeJS.Timeout | undefined

fs.watch(catalogPathOnDisk, { persistent: false }, () => {
  if (changeLoadTask != null) clearTimeout(changeLoadTask)
  changeLoadTask = setTimeout(() => {
    catalogData = JSON.parse(fs.readFileSync(catalogPathOnDisk).toString())
    changeLoadTask = undefined
  }, 500)
})

const catalog = (id?: string): CatalogItem | undefined => (
  id == null || catalogData[id]?.recycled === true ? undefined : catalogData[id]
)

const saveCatalog = (id: string, newRecords: Partial<CatalogItem>): void => {
  catalogData[id] = { ...catalogData[id], ...newRecords }
  fs.writeFileSync(catalogPathOnDisk, JSON.stringify(catalogData, null, 4))
}

export { catalog, getServerPath, saveCatalog }
