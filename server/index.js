import 'dotenv/config'
import { connectDatabase } from './config/database.js'
import { createApp } from './app.js'

const { MONGODB_URI: uri, SESSION_SECRET: secret, PORT = 3000, NODE_ENV } = process.env
await connectDatabase(uri)
const production = NODE_ENV === 'production'
const app = createApp({ uri, secret, production })
app.listen(Number(PORT), production ? '0.0.0.0' : '127.0.0.1', () => {
  console.log('Caretime listening on port ' + PORT)
})
