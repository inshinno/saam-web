import { NextApiRequest, NextApiResponse } from 'next'
import { Server } from 'socket.io'

import fileToAif from '../../../native/file-to-aif'
import aifDiff from '../../service/aifDiff'
import { catalog, getServerPath } from '../../service/catalog'
import withExceptionFilter from '../../service/handle500'

const channelFn = (
  req: NextApiRequest, res: NextApiResponse
): void => {
  if ((res.socket as any).server.io != null) {
    console.log(new Date().toISOString() + ' Socket is already running')
  } else {
    const io = new Server((res.socket as any).server, {
      path: '/ax/saam/api/channel-s',
      cors: {
        origin: 'https://strear.cc'
      }
    })
    const socketId = (Math.random() * 0xffffffff | 0).toString(16)
    console.log(
      new Date().toISOString() + ' ' + socketId + ' Socket initialized'
    )

    io.on('connection', async (socket) => {
      console.log(
        new Date().toISOString() + ' ' + socketId +
        ' Socket connected ' + socket.id
      )

      const queryId = socket.handshake.query.videoId
      const videoId = Array.isArray(queryId) ? queryId[0] : queryId
      const lastFrame = catalog(videoId)?.last_frame

      if (videoId == null) {
        socket.emit('err', 'missing video id')
        socket.disconnect(true)
        return
      }

      if (lastFrame == null) {
        socket.emit('err', 'not found')
        socket.disconnect(true)
        return
      }

      const aifCache: Array<{
        w: number
        h: number
        f: number
        m: boolean
        a: ArrayBuffer
      }> = []

      const getAif = (
        w: number, h: number, f: number, m: boolean
      ): ArrayBuffer => {
        const aifFromCache = aifCache.find(
          it => it.w === w && it.h === h && it.f === f && it.m === m
        )?.a

        if (aifFromCache != null) {
          return aifFromCache
        } else {
          const aif = fileToAif(
            w, h, getServerPath(videoId, `${Math.max(1, Math.min(lastFrame | 0, f))}.jpg`), m
          )
          aifCache.unshift({ w, h, f, m, a: aif })
          aifCache.slice(20, Infinity)
          return aif
        }
      }

      let bytesOut = 0

      socket.on(
        'fr', (
          w: number, h: number, f: number, r: number, m: boolean
        ) => {
          const aif = getAif(w, h, f, m)
          const diff = (
            w * h * (m ? 1 : 4) + 4 === aif.byteLength
              ? aifDiff(m, getAif(w, h, f, m), getAif(w, h, r, m))
              : null
          )
          if (diff != null) {
            bytesOut += diff.byteLength
            socket.emit('r', f, r, diff)
          } else {
            bytesOut += aif.byteLength
            socket.emit('r', f, -r, aif) // answer that no need to refer
          }
        }
      )

      socket.on(
        'f', (
          w: number, h: number, f: number, m: boolean
        ) => {
          const aif = getAif(w, h, f, m)
          bytesOut += aif.byteLength
          socket.emit('r', f, NaN, aif)
        }
      )

      socket.on('ping', () => {
        socket.emit('pingback')
      })

      socket.on('disconnect', (reason) => {
        console.log(
          new Date().toISOString() + ' ' + socketId +
          ' Socket closed    ' + socket.id +
          ', sent ' + bytesOut.toLocaleString() + ' bytes: ' + reason
        )
      })
    });

    (res.socket as any).server.io = io
  }
  res.end()
}

export default withExceptionFilter(channelFn)
