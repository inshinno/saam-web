import makeGetFileFn from '../../../service/serveFile'

export const config = {
  api: {
    responseLimit: false
  }
}

export default makeGetFileFn('video/mp4', 'clip')
