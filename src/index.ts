import { Hono } from 'hono'
import { serveStatic } from '@hono/bun'
import { lojaRoutes } from './api/routes'

const app = new Hono()

app.route("/loja", lojaRoutes)

app.get("/health", (c) => {
   return c.json({ status: "ok", timestamp: new Date().toISOString() }, 200);
});

app.use('/*', serveStatic({ root: './public' }))

export default app
