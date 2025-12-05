express = require('express')
routes = require('./routes')
http = require('http')
path = require('path')

app = express()

app.configure ()->
  app.set('port', process.env.PORT || 8080)
  app.set('views', __dirname + '/views')
  app.set('view engine', 'ejs')
  app.use(express.bodyParser())
  app.use(express.static(path.join(__dirname, 'public')))
  app.use(app.router)
  app.use routes.error404

app.post '/compile', routes.indexpost

http.createServer(app).listen app.get('port'), ()->
  console.log("Express server listening on port " + app.get('port'))
