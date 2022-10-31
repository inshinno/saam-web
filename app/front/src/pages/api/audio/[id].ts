import makeServeFileFn from '../../../service/serveFile'

export const config = {
  api: {
    responseLimit: '8mb'
  }
}

export default makeServeFileFn('media/mpeg', 'wave.mp3')
