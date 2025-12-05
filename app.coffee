cluster = require('cluster')
numCPUs = require('os').cpus().length

if cluster.isMaster
  for i in [1..numCPUs]
    cluster.fork()
else
  express = require('express')
  routes = require('./routes')
  http = require('http')
  path = require('path')
  bodyParser = require('body-parser')
  methodOverride = require('method-override')
  cookieParser = require('cookie-parser')
  session = require('express-session')

  app = express()

  # Set port
  app.set('port', process.env.PORT || 3000)

  # Set views
  app.set('views', __dirname + '/views')
  app.set('view engine', 'ejs')

  # Middleware
  app.use(express.favicon())
  # app.use(express.logger('dev'))
  app.use(bodyParser.urlencoded({ extended: true }))
  app.use(methodOverride('_method'))
  app.use(cookieParser('your secret here'))
  app.use(session({ secret: 'your secret here', resave: false, saveUninitialized: true }))
  app.use(require('stylus').middleware(__dirname + '/public'))
  app.use(express.static(path.join(__dirname, 'public')))

  # Routes
  app.post '/compile', routes.indexpost
  app.use routes.error404

  # Error handling
  # app.use(express.errorHandler())

  # Start server
  http.createServer(app).listen app.get('port'), ()->
    console.log("Express server listening on port " + app.get('port'))
