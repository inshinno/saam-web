import fs from 'fs'
import path from 'path'

import { Catalog, CatalogItem, CatalogList, CatalogResponse, matchHighlight } from './interface'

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

const listCatalog = (query?: string, afterId?: string, length = Infinity): CatalogResponse => {
  let allEntries = Object.entries(catalogData)
  if (afterId != null) {
    allEntries = allEntries.slice(allEntries.findIndex(([id]) => id === afterId) + 1)
  }

  const list: CatalogList = []

  for (let i = 0, lastIndex = -1; i < length + 1; i++) {
    const newIndex = allEntries.slice(lastIndex + 1).findIndex(
      ([, catalog]) => (
        catalog.recycled !== true && matchHighlight(catalog.name, query) !== -1
      )
    )
    lastIndex = lastIndex + 1 + newIndex

    console.log(afterId)

    if (newIndex !== -1) {
      const [id, catalog] = allEntries[lastIndex]
      list.push({
        id,
        name: catalog.name,
        likes: catalog.likes
      })
    } else {
      break
    }
  }

  const hasMore = list.length >= length + 1
  if (hasMore) {
    list.length = length
  }

  return { list, hasMore }
}

const getNewId = (): string => (
  `${Math.max(...(
    Object.keys(catalogData).map(it => parseInt(it))
      .filter(it => Number.isSafeInteger(it))
  )) + 1}`
)

export { catalog, getServerPath, saveCatalog, listCatalog, getNewId }
