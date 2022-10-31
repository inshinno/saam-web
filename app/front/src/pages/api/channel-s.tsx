import { NextApiRequest, NextApiResponse } from 'next'
import { Server as SocketServer } from 'socket.io'

import http from 'http'
import net from 'net'

import fileToAif from '../../../native/file-to-aif'
import aifDiff from '../../service/aifDiff'
import { catalog, getServerPath } from '../../service/catalog'
import withExceptionFilter from '../../service/handle500'
import { ServerFirstFrame } from '../../service/responses'

type SocketServerWithId = SocketServer & { ioID: string }

type HttpSocketWithServer = (
  net.Socket & {
    server: http.Server & { io?: SocketServerWithId }
  }
)

const channelFn = (
  _req: NextApiRequest, res: NextApiResponse
): void => {
  const httpSocket: HttpSocketWithServer = res.socket as any

  const log = (ioID: string, msg: string): void => {
    console.log(new Date().toISOString() + ' ' + ioID, msg)
  }

  if (httpSocket.server.io != null) {
    log(httpSocket.server.io.ioID, 'Socket server is already running')
  } else {
    httpSocket.server.io = (
      new SocketServer(httpSocket.server, {
        path: '/ax/saam/api/channel-s',
        cors: {
          origin: 'https://strear.cc'
        }
      })
    ) as SocketServerWithId
    httpSocket.server.io.ioID = (Math.random() * 0x7fffffff | 0).toString(16)

    const io = httpSocket.server.io

    log(io.ioID, 'Socket server initialized')

    io.on('connection', async (socket) => {
      log(io.ioID, 'Websocket connected ' + socket.id)

      const queryVideoId = socket.handshake.query.videoId
      const videoId = Array.isArray(queryVideoId) ? queryVideoId[0] : queryVideoId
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
            w, h, getServerPath(
              videoId, `${Math.max(ServerFirstFrame, Math.min(lastFrame | 0, f))}.jpg`
            ), m
          )
          aifCache.unshift({ w, h, f, m, a: aif })
          if (aifCache.length > 20) aifCache.length = 20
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
        log(
          io.ioID,
          `Websocket closed    ${socket.id}, ` +
          `sent ${bytesOut.toLocaleString()} bytes: ${reason}`
        )
      })
    })
  }
  res.end()
}

export default withExceptionFilter(channelFn)
