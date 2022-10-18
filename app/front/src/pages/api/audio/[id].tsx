import makeGetFileFn from '../../../service/serveFile'

export const config = {
  api: {
    responseLimit: '8mb'
  }
}

export default makeGetFileFn('media/mpeg', 'wave.mp3')
