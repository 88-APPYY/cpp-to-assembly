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

exports.indexpost = (req, res)->	# Handle optimization levels
	optimize = ""
	if req.body.optimize? and req.body.optimize != "0"
		optimize = "-O#{req.body.optimize}"
	lang=if req.body.language=="c" then "c" else "cpp"

	# generate file name with more uniqueness to avoid conflicts
	fileid=Date.now() + "-" + Math.floor(Math.random()*1000000)
	# Use appropriate compiler based on language and architecture
	if req.body.arm
		compiler = if lang == "c" then "arm-linux-gnueabi-gcc-4.6" else "arm-linux-gnueabi-g++-4.6"
	else
		compiler = if lang == "c" then "gcc" else "g++"
	asm=if req.body.intel_asm then "-masm=intel" else ""

	# Update allowed standards to include new options
	allowedstandards = [
		'c99'
		'c11'
		'c++11'
		'c++14'
		'c++17'
	]

	if allowedstandards.indexOf(req.body.standard) > -1
		standard = req.body.standard
	else
		# Default to c99 for C and c++11 for C++
		standard = if lang == "c" then 'c99' else 'c++11'

	# File paths
	inputFilePath = "/tmp/test#{fileid}.#{lang}"
	objectFilePath = "test#{fileid}.o"

	# Cleanup function to ensure all temporary files are deleted
	cleanup = ()->
		# Delete input file
		fs.unlink inputFilePath, (err)->
			# Ignore errors if file doesn't exist
		# Delete object file
		fs.unlink objectFilePath, (err)->
			# Ignore errors if file doesn't exist

	#Write input to file with error handling
	fs.writeFile inputFilePath, req.body.ccode, (err)->
		if err
			cleanup()
			res.json({error:"Server Error: unable to write to temp directory"})
		else
			# execute GCC with timeout and buffer limits
			compilecmd = "c-preload/compiler-wrapper #{compiler} #{asm} " +
							"-std=#{standard} -c #{optimize} -Wa,-ald " +
							"-g #{inputFilePath}"
			exec compilecmd,
				{timeout:15000, maxBuffer: 1024 * 1024 * 15},
				(error, stdout, stderr)->
					# Always cleanup temporary files
					cleanup()
					
					if error?
						# Improved error message with stderr
						errorMessage = error.toString()
						if stderr and stderr.trim()
							errorMessage += "\n\nCompiler Output:\n" + stderr.trim()
						res.json({error: errorMessage})
					else if not stdout or stdout.trim() == ""
						# Handle empty output case
						res.json({error: "Compiler returned empty output. Please check your code."})
					else
						try
							# parse standard output with error handling
							blocks = decodeCode(stdout, req.body.ccode)
							res.json(blocks)
						catch parseError
							res.json({error: "Error parsing compiler output: " + parseError.toString()})
