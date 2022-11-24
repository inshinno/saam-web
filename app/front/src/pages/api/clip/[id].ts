import respondFileFn from '../../../service/serveFile'

export const config = {
  api: {
    responseLimit: false
  }
}

export default respondFileFn('video/mp4', 'clip')
