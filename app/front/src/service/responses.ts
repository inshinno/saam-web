export interface CatalogItem {
  'name': string
  'original_url': string[]
  'likes': number
  'uploader'?: string
  'ip': string
  'date': string
  'notes'?: string
  'framerate': [number, number]
  'last_frame': number
  'original_bitrate': number
  'has_subtitle'?: boolean
  'vibrantHue': number
  'recycled'?: boolean
}

export type Catalog = Record<string, CatalogItem>

export interface CatalogPair {
  id: string
  catalog: CatalogItem
}

export type CatalogList = Array<{
  id: string
  'name': string
  'likes': number
}>

export const matchHighlight = (name: string, highlight?: string): number => (
  highlight == null || highlight.length === 0
    ? 0
    : name.toLowerCase().indexOf(highlight.toLowerCase())
)

export const ServerFirstFrame = 1
export const FirstFrameSize = [160, 45]

export interface NewLikes {
  newLikes: number
}

export interface ResponseOk {
  msg: 'ok'
}

export interface ResponseError {
  msg: string
}
