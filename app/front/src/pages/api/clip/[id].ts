import makeServeFileFn from '../../../service/serveFile'

export const config = {
  api: {
    responseLimit: false
  }
}

export default makeServeFileFn('video/mp4', 'clip')
