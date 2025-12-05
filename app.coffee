# Express服务器配置

express = require('express')
path = require('path')
fs = require('fs')

app = express()
port = process.env.PORT || 8080

# 视图引擎设置
app.set 'views', path.join(__dirname, 'views')
app.set 'view engine', 'ejs'

# 中间件配置
app.use express.logger('dev')
app.use express.bodyParser()
app.use express.methodOverride()
app.use express.static(path.join(__dirname, 'public'))

# 开发环境错误处理
if 'development' == app.get('env')
  app.use express.errorHandler()

# 路由配置
routes = require('./routes')

# GET / - 显示主页
app.get '/', (req, res) ->
  res.sendfile(path.join(__dirname, 'public', 'index.html'))

# POST /compile - 编译代码
app.post '/compile', routes.indexpost

# 404错误处理
app.use (req, res, next) ->
  res.status(404)
  res.render('404', { title: 'C/C++ to Assembly' })

# 启动服务器
app.listen port, () ->
  console.log('Server running at http://localhost:' + port + '/')

