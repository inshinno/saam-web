import { type UploadFormData } from '../../service/interface'

export interface UploadProgress {
  totalBytes: number
  sentPercentage: number
  eta: number
  waitingForServer: boolean
}

const BlankUploadProgress: UploadProgress = {
  totalBytes: NaN,
  sentPercentage: 0,
  eta: NaN,
  waitingForServer: false
}

const FinishedUploadProgress: UploadProgress = {
  totalBytes: NaN,
  sentPercentage: 100,
  eta: 0,
  waitingForServer: false
}

// eslint-disable-next-line @typescript-eslint/promise-function-async
const uploadWorker = async (
  form: UploadFormData,
  setUploadProgress: (p: UploadProgress) => void
): Promise<void> => {
  await new Promise((_resolve, _reject) => {
    const resolve = (): void => {
      setUploadProgress(FinishedUploadProgress)
      _resolve(undefined)
    }

    const reject = (reason: Error): void => {
      setUploadProgress(BlankUploadProgress)
      _reject(reason)
    }

    const beginTime = Date.now()

    const postData = new FormData()
    for (const [key, value] of Object.entries(form)) {
      if (Array.isArray(value)) {
        for (const item of value) {
          type ArrayItemType = Extract<UploadFormData[keyof UploadFormData], any[]>[0]
          const it = item as ArrayItemType
          if (it != null) {
            postData.append(`${key}[]`, it)
          }
        }
      } else {
        type ItemType = Exclude<UploadFormData[keyof UploadFormData], any[]>
        const it = value as ItemType
        if (it != null) {
          postData.append(key, it as string | Blob)
        }
      }
    }

    const onerror = (): void => {
      const msg: string | undefined = xhr.response?.msg
      reject(new Error(msg != null && msg !== '' ? msg : xhr.statusText))
    }
    const onabort = (): void => {
      reject(new Error('XMLHttpRequest aborted'))
    }

    const xhr = new XMLHttpRequest()

    xhr.onerror = onerror
    xhr.upload.onerror = onerror
    xhr.onabort = onabort
    xhr.upload.onabort = onabort
    xhr.responseType = 'json'

    let [lastP, lastT, lastV, lastS] = [0, 0, 0, 0]

    type avgType = (v1: number, n1: number, v2: number, n2: number) => number
    const avg: avgType = (v1, n1, v2, n2) => v1 === 0 ? n2 : v1 * n1 + v2 * n2

    xhr.upload.onprogress = (e) => {
      const { loaded, total } = e

      const p = loaded / total
      const t = (Date.now() - beginTime) / 1000
      const v = avg(0.12, lastV, 0.88, (p - lastP) / (t - lastT))
      const eta = (1 - p) / v
      const s = Math.max(0, avg(0.5, lastS, 0.5, eta + t));
      [lastP, lastT, lastV, lastS] = [p, t, v, s]

      setUploadProgress({
        sentPercentage: 99 * loaded / total,
        totalBytes: total,
        eta: s - t + 0.999,
        waitingForServer: loaded === total
      })
    }

    xhr.onload = () => {
      const msg: string | undefined = xhr.response?.msg
      if (msg === 'ok') {
        resolve()
      } else {
        reject(new Error(msg != null && msg !== '' ? msg : xhr.statusText))
      }
    }

    xhr.open('POST', '/ax/saam/api/add')
    xhr.send(postData)
  })
}

export { BlankUploadProgress, FinishedUploadProgress, uploadWorker }
