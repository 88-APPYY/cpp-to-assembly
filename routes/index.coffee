fs = require('fs')
util = require('util')

exec = require('child_process').exec
decodeCode=(asm,code)->
	# split input
	asm_lines = asm.split("\n")
	code_lines = code.split("\n")
	labels={}
	label_data={}
	currentlabel=null
	files=[]
	readmode=false
	currentline=0

	for asline in asm_lines
		linedata=/^[ ]+[0-9]+ (.*)/m.exec(asline)
		if linedata?
			# parse file start markers '.file "filename"'
			file=/^[ \t]*\.file[ \t]+([0-9]*)?[ ]?\"([^"]*)"/m.exec(linedata[1])
			if file?
				fid=if file[1] then file[1] else 0

				fname=file[2]
				files[parseInt(fid)]= /(^test|\/test)/.test(fname)
				readmode=files[parseInt(fid)]
				currentline=0
			else
				# scan for labels
				label=/\.([^ :]*):/m.exec(linedata[1])
				if label?
					if labels[label[1]]?
						labels[label[1]]++
					else
						if currentlabel? and currentlabel < 1
							delete label_data[currentlabel]

						labels[label[1]]= 0
						label_data[label[1]]= {0:linedata[1]+"\n"}
						currentlabel=label[1]
				else if currentlabel?
					# parse .loc
					loc= /^[ \t]*.loc ([0-9]+) ([0-9]+)/.exec(linedata[1])
					if loc?
						readmode=files[parseInt(loc[1])]
						currentline=if readmode then parseInt(loc[2]) else 0
					else
						if not label_data[currentlabel][currentline]?
							label_data[currentlabel][currentline]=""
						label_data[currentlabel][currentline]+= linedata[1]+"\n"
						if readmode
							labels[currentlabel]++

	if currentlabel? and currentlabel < 1
		delete label_data[currentlabel]
	{code:code_lines,asm:label_data}


exports.error404 = (req, res)->
  res.status(404)
  res.render('404', { title: 'C/C++ to Assembly' })

exports.indexpost = (req, res)->
	optimize=if req.body.optimize? then "-O2" else ""
	lang=if req.body.language=="c" then "c" else "cpp"

	# generate file name with more entropy
	fileid=Math.random().toString(36).substr(2, 10)
	compiler=if req.body.arm then "arm-linux-gnueabi-g++-4.6" else "gcc"
	asm=if req.body.intel_asm then "-masm=intel" else ""

	allowedstandards = [
		'c++11'
		'c++14'
		'c99'
	]

	if allowedstandards.indexOf(req.body.standard) > -1
		standard = req.body.standard
	else
		standard = 'c99'

	# Validate and sanitize user input to prevent security issues
	ccode=req.body.ccode?.replace(/[^\x20-\x7E\n\r]/g, '') ? ''

	#Write input to file with proper permissions
	fs.writeFile "/tmp/test#{fileid}.#{lang}", ccode, {mode: 0o600}, (err)->
		if err
			res.json({error:"Server Error: unable to write to temp directory"})
		else
			# execute GCC with proper escaping
			compilecmd = "c-preload/compiler-wrapper #{compiler} #{asm} " +
							"-std=#{standard} -c #{optimize} -Wa,-ald " +
							"-g /tmp/test#{fileid}.#{lang}"
			exec compilecmd,
				{timeout:15000,maxBuffer: 1024 * 1024*20},
				(error, stdout, stderr)->
					# Clean up temporary files regardless of success or failure
					cleanup = ()->
						fs.unlink("/tmp/test#{fileid}.#{lang}", (e)->)
						fs.unlink("test#{fileid}.o", (e)->)

					if error?
						# Combine error and stderr for more detailed error message
						errorMsg = error.toString()
						if stderr? and stderr.trim() != ''
							errorMsg += "\n" + stderr
						res.json({error:errorMsg})
						cleanup()
					else
						# parse standard output
						blocks=decodeCode(stdout,req.body.ccode)

						# send result as json to the client
						res.json(blocks)

						cleanup()
