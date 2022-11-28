import { UploadFormData } from '../../service/interface'

export interface UploadProgress {
  totalBytes: number
  sentPercentage: number
  eta: number
}

const BlankUploadProgress = {
  totalBytes: NaN,
  sentPercentage: 0,
  eta: NaN
}

// eslint-disable-next-line @typescript-eslint/promise-function-async
const uploadWorker = (
  form: UploadFormData,
  setUploadProgress: (p: UploadProgress) => void
): Promise<void> => (new Promise((_resolve, _reject) => {
  const resolve = (): void => {
    setUploadProgress({
      totalBytes: NaN,
      sentPercentage: 100,
      eta: 0
    })
    _resolve()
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
        if (value != null) {
          postData.append(`${key}[]`, item)
        }
      }
    } else {
      if (value != null) {
        postData.append(key, value)
      }
    }
  }

  const onerror = (): void => {
    const msg = xhr.response?.msg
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

  xhr.upload.onprogress = (e) => {
    setUploadProgress({
      sentPercentage: Math.floor(e.loaded / e.total * 9900) / 100,
      totalBytes: e.total,
      eta: (e.total - e.loaded) / (e.loaded / (Date.now() - beginTime)) / 1000 + 0.499
    })
  }

  xhr.onload = () => {
    const msg = xhr.response?.msg
    if (msg === 'ok') {
      resolve()
    } else {
      reject(new Error(msg != null && msg !== '' ? msg : xhr.statusText))
    }
  }

  xhr.open('POST', '/ax/saam/api/add')
  xhr.send(postData)
}))

export { BlankUploadProgress, uploadWorker }
