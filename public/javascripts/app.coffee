# CodeBlock class - Represents a block of original code
class CodeBlock
  constructor:(@el, @gap, @normaloff)->
  getPos:()->
      x: 0,
      y1: $(@el).offset().top - @normaloff,
      y2: $(@el).outerHeight() + $(@el).offset().top - @normaloff

# AsmBlock class - Represents a block of assembly code
class AsmBlock
  constructor:(@el, @gap, @normaloff)->
  getPos:()->
    start = $(@el).offset().top - @normaloff
    return {
      x: @parent.gap + 2,
      y1: start,
      y2: start + $(@el).outerHeight()
    }
  update:()->
    right = @getPos()
    left = @parent.left.getPos()
    @path.attr("path", "M" + (left.x) + " " + (left.y1) + " C " + ((right.x - left.x) / 2) + " " + (left.y1) + " " + ((right.x - left.x) / 2) + " " + (right.y1) + " " + (right.x) + " " + (right.y1) + " L " + (right.x) + " " + (right.y2) + " C " + ((right.x - left.x) / 2) + " " + (right.y2) + " " + ((right.x - left.x) / 2) + " " + (left.y2) + " " + (left.x) + " " + (left.y2) + " z")
    return

# LineCanvas class - Manages the canvas for drawing connection lines
class LineCanvas
  constructor:(@paper, @left, @max, @gap)->
    @container = []
    @paper.setSize(@gap, @max)
  add:(item)->
    @container.push(item)
  update:()->
    item.update() for item in @container
    return

pcodeb = null
codeb = null
lockedLine = null
link = (asm_code, c_codecode, current, permanent) ->
  prefix = if permanent then "p" else ""
  color = if permanent then "#B8FF79" else "#ffee79"
  
  # Clear previous highlights
  if not permanent
    $(" .glow").removeClass("glow")
    $("#connection").remove()
    codeb = null
  
  # Clear previous permanent highlights if clicking a new line
  if permanent and lockedLine isnt current
    $(" .pglow").removeClass("pglow")
    $("#pconnection").remove()
    pcodeb = null
    lockedLine = current

  gap = asm_code.offset().left - c_codecode.offset().left - $(current).outerWidth() + 4
  connection = $ """<div id="#{prefix}connection"></div>"""
  $(current).parent().append(connection)
  
  connection.css
    "margin-left": $(current).outerWidth() - 1
    "top": c_codecode.offset().top - $(current).parent().parent().offset().top
  
  normaloff = c_codecode.offset().top
  max = Math.min(c_codecode.height(), asm_code.height())
  
  # Create SVG canvas using Raphael.js
  paper = Raphael("#{prefix}connection", gap, max)
  lcanvas = new LineCanvas(paper, new CodeBlock(current, gap, normaloff), max, gap)
  
  $(current).addClass("#{prefix}glow")
  k2 = $(current).data("id") + 1
  
  $(".link#{k2}").each ()->
    $(this).addClass("#{prefix}glow")
    asmb = new AsmBlock($(this), gap, normaloff)
    asmb.path = paper.path("M 0 0 1 1 z")
    asmb.path.attr({stroke: "none", fill: color})
    asmb.parent = lcanvas
    asmb.update()
    lcanvas.add(asmb)
    return
  
  if permanent
    pcodeb = lcanvas
  else
    codeb = lcanvas

  return
render = (data) ->
  # Hide previous results and error
  $("#code-comparison").hide()
  $("#error-container").hide()
  
  # If error message received
  if data.error?
    # Reset submit button
    $("#compile").button('reset')
    # Show error message
    $("#error-message").text(data.error)
    $("#error-container").show()
    # Scroll to error message
    $('html, body').animate {
      scrollTop: $("#error-container").offset().top - 100
    }, 380
  
  else if data.code?
    # Clear previous data
    $("#original-code").html("")
    $("#assembly-code").html("")
    
    pcodeb = null
    codeb = null
    lockedLine = null
    
    # Store original and assembly code for copy functionality
    window.originalCode = data.code.join("\n")
    window.assemblyCode = []
    
    # Render original code
    $.each data.code, (k, v) ->
      code_block = $ """<pre></pre>"""
      code_block.data "id", k
      code_block.attr "id", "code#{k}"
      code_block.text(v)
      code_block.addClass "sh_cpp code#{k}"
      $("#original-code").append code_block
      return
    
    # Render assembly code
    $.each data.asm, (k, v) ->
      $.each v, (k2, v2) ->
        asm_block = $ """<pre></pre>"""
        asm_block.text(v2)
        asm_block.addClass "sh_asm link#{k2}"
        $("#assembly-code").append asm_block
        window.assemblyCode.push(v2)
        return
      return
    
    window.assemblyCode = window.assemblyCode.join("\n")
    
    # Get code containers
    c_codecode = $("#original-code")
    asm_code = $("#assembly-code")
    
    # Setup scroll synchronization
    syncScroll = (source, target) ->
      source.scroll ()->
        target.scrollTop(source.scrollTop())
        if codeb?
          codeb.update()
        if pcodeb?
          pcodeb.update()
    
    syncScroll(c_codecode, asm_code)
    syncScroll(asm_code, c_codecode)
    
    # Setup click event for permanent lock
    c_codecode.find("pre").click ()->
      link(asm_code, c_codecode, this, true)
      k2 = $(this).data("id") + 1
      first = $(" .link#{k2}").first()
      if first.length > 0
        # Sync scroll positions
        scrollPos = first.offset().top - asm_code.offset().top + asm_code.scrollTop()
        asm_code.scrollTop(scrollPos)
        c_codecode.scrollTop($(this).offset().top - c_codecode.offset().top + c_codecode.scrollTop())
    
    # Setup hover event for temporary highlight
    c_codecode.find("pre").hover ()->
      link(asm_code, c_codecode, this, false)
    , ()->
      if not $(this).hasClass("pglow")
        codeb = null
        $(" .glow").removeClass("glow")
        $("#connection").remove()
      return
    
    # Highlight code
    sh_highlightDocument()
    
    # Reset submit button
    $("#compile").button('reset')
    
    # Show results and scroll to them
    $("#code-comparison").show()
    $('html, body').animate {
      scrollTop: $("#code-comparison").offset().top - 20
    }, 500

# Copy to clipboard function
copyToClipboard = (text, button) ->
  temp = $ """<textarea></textarea>"""
  temp.val(text).appendTo('body')
  temp.select()
  document.execCommand('copy')
  temp.remove()
  
  # Visual feedback
  originalText = button.html()
  button.html('<span class="glyphicon glyphicon-ok"></span> Copied!')
  button.addClass('copied')
  
  setTimeout ()->
    button.html(originalText)
    button.removeClass('copied')
  , 2000

# On page load
$ ()->
  # Initialize Bootstrap dropdown
  $("#fileselect").dropdown()
  
  # Load sample code
  $("#fileselect li a").click (event)->
    event.preventDefault()
    $("#loadcode").button('loading')
    programm = $(this).data("programm")
    lang = $(this).data("lang")
    $("#lang_#{lang}").prop("checked", true)
    
    $.get "code/#{programm}.html", (data)->
      $("#ccode").val(data)
      $("#loadcode").button('reset')
  
  # Compile button click
  $("#compile").click (e)->
    e.preventDefault()
    
    # Check if code is empty
    if $.trim($("#ccode").val()) == ""
      $("#error-message").text("Please enter some code to compile.")
      $("#error-container").show()
      $('html, body').animate {
        scrollTop: $("#error-container").offset().top - 100
      }, 380
      return false
    
    $(this).button('loading')
    
    $.post "/compile", $("form").serialize(), (response)->
      render(response)
    .fail (jqXHR, textStatus, errorThrown)->
      # Handle AJAX errors
      $("#compile").button('reset')
      $("#error-message").text("Server error: " + errorThrown)
      $("#error-container").show()
      $('html, body').animate {
        scrollTop: $("#error-container").offset().top - 100
      }, 380
    
    return false
  
  # Copy original code button
  $("#copy-original").click ()->
    if window.originalCode?
      copyToClipboard(window.originalCode, $(this))
  
  # Copy assembly code button
  $("#copy-assembly").click ()->
    if window.assemblyCode?
      copyToClipboard(window.assemblyCode, $(this))
  
  # Initialize compilation command display
  updateCompilationCommand = ()->
    lang = $("input[name='language']:checked").val()
    optimize = if $("input[name='optimize']:checked").length then " -O2" else ""
    arm = if $("input[name='arm']:checked").length then " -marm" else ""
    intel = if $("input[name='intel_asm']:checked").length then " -masm=intel" else ""
    standard = $("select[name='standard']").val()
    
    cmd = "gcc -S -std=#{standard}#{optimize}#{arm}#{intel}"
    $("#compilation_string").text(cmd)
  
  # Update compilation command when settings change
  $("input[name='language'], input[name='optimize'], input[name='arm'], input[name='intel_asm'], select[name='standard']").change updateCompilationCommand
  
  # Initial update
  updateCompilationCommand()
  
  return
 
 