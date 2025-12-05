// 代码可视化相关类
var AsmBlock, CodeBlock, LineCanvas;
// 全局变量
var codeb, pcodeb;
// 函数声明
var link, render, updateCompilationCommand, formatCode;

CodeBlock = (function() {

  function CodeBlock(el, c_codecode, normaloff) {
    this.el = el;
    this.c_codecode = c_codecode;
    this.normaloff = normaloff;
  }

  CodeBlock.prototype.getPos = function() {
    return {
      x: 0,
      y1: $(this.el).offset().top - this.normaloff,
      y2: $(this.el).outerHeight() + $(this.el).offset().top - this.normaloff
    };
  };

  return CodeBlock;

})();

AsmBlock = (function() {

  function AsmBlock(el, c_codecode, normaloff) {
    this.el = el;
    this.c_codecode = c_codecode;
    this.normaloff = normaloff;
  }

  AsmBlock.prototype.getPos = function() {
    var start;
    start = $(this.el).offset().top - this.normaloff;
    return {
      x: this.parent.gap + 2,
      y1: start,
      y2: start + $(this.el).outerHeight()
    };
  };

  AsmBlock.prototype.update = function() {
    var left, right;
    right = this.getPos();
    left = this.parent.left.getPos();
    this.path.attr("path", "M" + left.x + " " + left.y1 + " C " + ((right.x - left.x) / 2) + " " + left.y1 + " " + ((right.x - left.x) / 2) + " " + right.y1 + " " + right.x + " " + right.y1 + " L " + right.x + " " + right.y2 + " C " + ((right.x - left.x) / 2) + " " + right.y2 + " " + ((right.x - left.x) / 2) + " " + left.y2 + " " + left.x + " " + left.y2 + " z");
  };

  return AsmBlock;

})();

LineCanvas = (function() {

  function LineCanvas(paper, left, max, gap) {
    this.paper = paper;
    this.left = left;
    this.max = max;
    this.gap = gap;
    this.container = [];
    this.paper.setSize(this.gap, this.max);
  }

  LineCanvas.prototype.add = function(item) {
    return this.container.push(item);
  };

  LineCanvas.prototype.update = function() {
    var item, _i, _len, _ref;
    _ref = this.container;
    for (_i = 0, _len = _ref.length; _i < _len; _i++) {
      item = _ref[_i];
      item.update();
    }
  };

  return LineCanvas;

})();

pcodeb = null;

codeb = null;

link = function(asm_code, c_codecode, current, permanent) {
  var color, connection, gap, k2, lcanvas, max, normaloff, paper, prefix;
  prefix = permanent ? "p" : "";
  color = permanent ? "#B8FF79" : "#ffee79";
  $("." + prefix + "glow").removeClass("" + prefix + "glow");
  $("#" + prefix + "connection").remove();
  gap = asm_code.offset().left - c_codecode.offset().left - $(current).outerWidth() + 4;
  connection = $("<div id=\"" + prefix + "connection\"></div>");
  $(current).parent().append(connection);
  connection.css({
    "margin-left": $(current).outerWidth() - 1,
    top: c_codecode.offset().top - $(current).parent().parent().offset().top
  });
  normaloff = c_codecode.offset().top;
  max = Math.min(c_codecode.height(), asm_code.height());
  paper = Raphael("" + prefix + "connection", gap, max);
  lcanvas = new LineCanvas(paper, new CodeBlock(current, gap, normaloff), max, gap);
  $(current).addClass("" + prefix + "glow");
  k2 = $(current).data("id") + 1;
  $(".link" + k2).each(function() {
    var asmb;
    $(this).addClass("" + prefix + "glow");
    asmb = new AsmBlock($(this), gap, normaloff);
    asmb.path = paper.path("M  0 0 1 1 z");
    asmb.path.attr({
      stroke: "none",
      fill: color
    });
    asmb.parent = lcanvas;
    asmb.update();
    lcanvas.add(asmb);
  });
  if (permanent) {
    pcodeb = lcanvas;
  } else {
    codeb = lcanvas;
  }
};

render = function(data) {
  var asm_code, c_codecode;
  
  // 重置编译按钮状态
  $("#compile").button('reset');
  $("#compile i").hide();
  
  if (data.error != null) {
    $("#code").html("");
    $("#error").text("Compilation Error: " + data.error).show();
    $('html, body').animate({
      scrollTop: $("#error").offset().top - 100
    }, 380);
    return;
  } else if (data.code != null && data.asm != null) {
    $("#error").text("").hide();
    $("#code").html("<h2>Code Comparison</h2>");
    c_codecode = $("<div class=\"span5\"></div>");
    asm_code = $("<div class=\"span6 offset1\"></div>");
    
    // 设置代码区域样式
    asm_code.css({
      "overflow": "auto",
      height: $(window).height() - 100,
      "border-left": "1px solid #ddd",
      "padding-left": "20px"
    });
    
    c_codecode.css({
      "overflow": "auto",
      height: $(window).height() - 100
    });
    
    // 滚动同步
    asm_code.scroll(function() {
      if (codeb != null) codeb.update();
      if (pcodeb != null) pcodeb.update();
    });
    
    c_codecode.scroll(function() {
      if (codeb != null) codeb.update();
      if (pcodeb != null) pcodeb.update();
    });
    
    $("#code").append(c_codecode);
    $("#code").append(asm_code);
    
    // 渲染源代码
    $.each(data.code, function(k, v) {
      var code_block;
      code_block = $("<pre></pre>");
      code_block.data("id", k);
      code_block.attr("id", "code" + k);
      code_block.text(v);
      code_block.addClass("sh_cpp code" + k);
      c_codecode.append(code_block);
    });
    
    // 渲染汇编代码
    $.each(data.asm, function(k, v) {
      $.each(v, function(k2, v2) {
        var asm_block;
        asm_block = $("<pre></pre>");
        asm_block.text(v2);
        asm_block.addClass("sh_asm link" + k2);
        asm_code.append(asm_block);
      });
    });
    
    // 点击源代码行显示关联的汇编代码
    c_codecode.find("pre").click(function() {
      var el, first, k2;
      link(asm_code, c_codecode, this, true);
      k2 = $(this).data("id") + 1;
      el = this;
      first = $(".link" + k2).first();
      if (first.length > 0) {
        asm_code.animate({
          scrollTop: first.offset().top - asm_code.offset().top + asm_code.scrollTop() - $(this).offset().top + asm_code.offset().top
        }, 1);
      }
    });
    
    // 悬停效果
    c_codecode.find("pre").hover(function() {
      link(asm_code, c_codecode, this, false);
    }, function() {
      codeb = null;
      $(".glow").removeClass("glow");
      $("#connection").remove();
    });
  } else {
    // 处理无效数据
    $("#code").html("");
    $("#error").text("Invalid response from server").show();
    $('html, body').animate({
      scrollTop: $("#error").offset().top - 100
    }, 380);
    return;
  }
  
  // 代码高亮
  sh_highlightDocument();
  
  // 滚动到代码区域
  return $('html, body').animate({
    scrollTop: $("#code").offset().top - 10
  }, 380);
};

updateCompilationCommand = function() {
  var arm, intel_asm, lang, optimize, standard;
  lang = $("input[name='language']:checked").val();
  optimize = $("input[name='optimize']:checked").length ? "-O2" : "";
  arm = $("input[name='arm']:checked").length ? "arm-linux-gnueabi-gcc-10" : "gcc";
  intel_asm = $("input[name='intel_asm']:checked").length ? "-masm=intel" : "";
  standard = $("select[name='standard']").val();
  return $("#compilation_string").text("c-preload/compiler-wrapper " + arm + " " + intel_asm + " -std=" + standard + " -c " + optimize + " -Wa,-ald -g /tmp/test.<lang>");
};

// 代码格式化函数
formatCode = function(code) {
  var indentLevel = 0;
  var indentSize = 4;
  var formatted = '';
  var lines = code.split('\n');
  
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim();
    
    // 跳过空行
    if (line === '') {
      formatted += '\n';
      continue;
    }
    
    // 减少缩进的情况
    if (line.match(/^[)}\]]/) || line.match(/^\}/)) {
      indentLevel = Math.max(0, indentLevel - 1);
    }
    
    // 添加缩进
    formatted += ' '.repeat(indentLevel * indentSize);
    
    // 添加行内容
    formatted += line;
    formatted += '\n';
    
    // 增加缩进的情况
    if (line.match(/[{(\[]$/) || line.match(/^if|^else|^for|^while|^do|^switch|^case|^default|^try|^catch|^finally|^class|^struct|^union|^enum|^namespace|^template/)) {
      indentLevel++;
    }
  }
  
  return formatted.trim();
};

$(document).ready(function() {
  // 初始化编译命令预览
  updateCompilationCommand();
  
  // 复制按钮功能
  $("#copy-code").click(function(e) {
    e.preventDefault();
    $("#ccode").select();
    try {
      document.execCommand('copy');
      alert("Code copied to clipboard!");
    } catch (err) {
      alert("Copy failed: " + err.message);
    }
  });
  
  // 粘贴按钮功能
  $("#paste-code").click(function(e) {
    e.preventDefault();
    $("#ccode").focus();
  });
  
  // 清空按钮功能
  $("#clear-code").click(function(e) {
    e.preventDefault();
    $("#ccode").val("");
  });
  
  // 代码格式化按钮功能
  $("#format-code").click(function(e) {
    e.preventDefault();
    var code = $("#ccode").val();
    if (code.trim() === "") {
      alert("Please enter some code to format");
      return;
    }
    try {
      var formattedCode = formatCode(code);
      $("#ccode").val(formattedCode);
      alert("Code formatted successfully!");
    } catch (err) {
      alert("Formatting failed: " + err.message);
    }
  });
  
  // 编译选项变更时更新命令预览
  $("input[name='language'], input[name='optimize'], input[name='arm'], input[name='intel_asm'], select[name='standard']").change(function() {
    updateCompilationCommand();
  });
  
  // 加载示例代码
  $("#fileselect a").click(function(e) {
    var lang, programm;
    e.preventDefault();
    programm = $(this).data("programm");
    lang = $(this).data("lang");
    
    $("#loadcode").button('loading');
    
    $.get("/code/" + programm + ".html", function(data) {
      $("#ccode").val(data);
      $("input[name='language'][value='" + lang + "']").prop("checked", true);
      updateCompilationCommand();
      $("#loadcode").button('reset');
    }).fail(function() {
      alert("Failed to load sample code");
      $("#loadcode").button('reset');
    });
  });
  
  // 编译按钮功能
  return $("#compile").click(function(e) {
    e.preventDefault();
    
    // 验证代码是否为空
    if ($("#ccode").val().trim() === "") {
      alert("Please enter some code to compile");
      return;
    }
    
    $("#compile").button('loading');
    $("#compile i").show();
    
    $.post("/compile", $("#compilation-form").serialize(), function(data) {
      render(data);
    }).fail(function(xhr, status, error) {
      $("#compile").button('reset');
      $("#compile i").hide();
      $("#error").text("Compilation failed: " + error).show();
      $('html, body').animate({ scrollTop: $("#error").offset().top - 100 }, 380);
    });
  });
});
