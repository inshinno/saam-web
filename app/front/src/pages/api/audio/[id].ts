import respondFileFn from '../../../service/serveFile'

export const config = {
  api: {
    responseLimit: '8MB'
  }
}

export default respondFileFn('media/mpeg', 'wave.mp3')
