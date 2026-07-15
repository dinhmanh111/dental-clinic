import { env } from './config/env.js'
import app from './app.js'

const server = app.listen(env.port, env.host, () => {
  console.log(`DentalPro API đang chạy tại http://${env.host}:${env.port}`)
})

server.ref()

const keepAlive = setInterval(Date.now, 2147483647)

server.on('close', () => {
  clearInterval(keepAlive)
})
