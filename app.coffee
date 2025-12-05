cluster = require('cluster')
numCPUs = require('os').cpus().length

if cluster.isMaster
  for i in [1..numCPUs]
    cluster.fork()
else
  express = require('express')
  favicon = require('serve-favicon')
  methodOverride = require('method-override')
  routes = require('./routes')
  http = require('http')
  path = require('path')

  app = express()

  app.set('port', process.env.PORT || 3000)
  app.set('views', __dirname + '/views')
  app.set('view engine', 'ejs')
  app.use(favicon(path.join(__dirname, 'public', 'favicon.ico')))
  # app.use(express.logger('dev'))
  app.use(express.json())
  app.use(express.urlencoded({ extended: false }))
  app.use(methodOverride())
  app.use(require('cookie-parser')('your secret here'))
  app.use(require('express-session')())
  app.use(require('stylus').middleware(__dirname + '/public'))
  app.use(express.static(path.join(__dirname, 'public')))
  app.use routes.error404

  app.post '/compile', routes.indexpost

  #app.configure 'development', ()->
  #  app.use(express.errorHandler())

  app.post '/compile', routes.indexpost

  http.createServer(app).listen app.get('port'), ()->
    console.log("Express server listening on port " + app.get('port'))
