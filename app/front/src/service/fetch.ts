import { type CatalogResponse, type NewLikes, type ResponseError, type ResponseOk } from './interface'

type ApiRoutes = 'rate' | string

type ResponseType<T extends ApiRoutes> =
  T extends 'rate' ? NewLikes :
    T extends 'q' ? CatalogResponse :
      T extends 'del' ? ResponseOk : ResponseError

const clientCallApi =
  async <T extends ApiRoutes>(
    route: T, id?: string, params?: Record<string, string>
  ): Promise<ResponseType<T>> => {
    let fullPath = '/ax/saam/api/' + route
    if (id != null) fullPath += '/' + encodeURIComponent(id)
    if (params != null) fullPath += '?' + new URLSearchParams(params).toString()

    const res = await fetch(fullPath)
    if (!res.ok) {
      throw new Error(`${res.status} ${res.statusText}`)
    }

    return await res.json()
  }

export default clientCallApi
