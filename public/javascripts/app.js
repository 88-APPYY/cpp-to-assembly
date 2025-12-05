var AsmBlock, CodeBlock, LineCanvas, codeb, link, pcodeb, render, updateCompileString;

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
  var asm_code, c_codecode, copyBtn;
  if (data.error != null) {
    $("#code").html("");
    $("#compile").button('reset');
    $("#error").text(data.error).show();
    $('html, body').animate({
      scrollTop: $("#error").offset().top - 100
    }, 380);
  } else if (data.code != null) {
    // 保存到编译历史
    var currentCode = $("#ccode").val();
    var asmText = data.asm.map(function(v) { return v.join("\n"); }).join("\n");
    addToHistory(currentCode, asmText);
    updateHistoryDropdown();
    $("#error").text("").hide();
    $("#code").html("<h2>Code Comparison</h2>");
    c_codecode = $("<div class=\"span5\"></div>");
    asm_code = $("<div class=\"span6 offset1\"></div>");
    asm_code.css({
      "overflow": "auto",
      height: $(window).height() - 150
    });
    pcodeb = null;
    codeb = null;
    c_codecode.css({
      "overflow": "auto",
      height: $(window).height() - 150
    });
    
    // 添加复制按钮
    copyBtn = function(getCode, title) {
      var btn = $("<button class=\"btn btn-mini copy-btn\" title=\"Copy to clipboard\"><i class=\"icon-copy\"></i> Copy</button>");
      btn.click(function() {
        try {
          var textArea = $("<textarea style=\"position:fixed;top:0;left:0;width:2em;height:2em;padding:0;border:none;outline:none;boxShadow:none;\" id=\"copy-textarea\"></textarea>");
          textArea.val(getCode());
          $("body").append(textArea);
          textArea.select();
          var successful = document.execCommand("copy");
          textArea.remove();
          
          if (successful) {
            var originalHTML = $(this).html();
            $(this).html("<i class=\"icon-ok\"></i> Copied");
            var that = this;
            setTimeout(function() {
              $(that).html(originalHTML);
            }, 2000);
          } else {
            alert("Failed to copy to clipboard. Please try again.");
          }
        } catch (err) {
          alert("Failed to copy to clipboard. Please try again.");
        }
      });
      return btn;
    };
    
    // 为C/C++代码区添加复制按钮
    var cCopyBtn = copyBtn(function() { return $("#ccode").val(); }, "Copy C/C++ code");
    var cHeader = $("<div class=\"code-header\"><h3>C/C++ Code <span class=\"pull-right\"></span></h3></div>");
    cHeader.find(".pull-right").append(cCopyBtn);
    c_codecode.append(cHeader);
    
    // 为汇编代码区添加复制按钮
    var asmCopyBtn = copyBtn(function() {
      var asmText = "";
      asm_code.find("pre.sh_asm").each(function() {
        asmText += $(this).text() + "\n";
      });
      return asmText;
    }, "Copy Assembly code");
    var asmHeader = $("<div class=\"code-header\"><h3>Assembly Code <span class=\"pull-right\"></span></h3></div>");
    asmHeader.find(".pull-right").append(asmCopyBtn);
    asm_code.append(asmHeader);
    
    // 滚动同步功能
    var syncScroll = function(src, dest) {
      var srcScrollTop = src.scrollTop();
      var srcHeight = src.height();
      var srcScrollHeight = src[0].scrollHeight;
      var destScrollHeight = dest[0].scrollHeight;
      var destScrollTop = (srcScrollTop / (srcScrollHeight - srcHeight)) * (destScrollHeight - srcHeight);
      dest.scrollTop(destScrollTop);
    };
    
    // 防止滚动事件循环触发
    var isSyncing = false;
    asm_code.scroll(function() {
      if (isSyncing) return;
      isSyncing = true;
      if (codeb != null) codeb.update();
      if (pcodeb != null) pcodeb.update();
      syncScroll(asm_code, c_codecode);
      isSyncing = false;
    });
    
    c_codecode.scroll(function() {
      if (isSyncing) return;
      isSyncing = true;
      if (codeb != null) codeb.update();
      if (pcodeb != null) pcodeb.update();
      syncScroll(c_codecode, asm_code);
      isSyncing = false;
    });
    
    $("#code").append(c_codecode);
    $("#code").append(asm_code);
    
    $.each(data.code, function(k, v) {
      var code_block;
      code_block = $("<pre></pre>");
      code_block.data("id", k);
      code_block.attr("id", "code" + k);
      code_block.text(v);
      code_block.addClass("sh_cpp code" + k);
      c_codecode.append(code_block);
    });
    
    $.each(data.asm, function(k, v) {
      $.each(v, function(k2, v2) {
        var asm_block;
        asm_block = $("<pre></pre>");
        asm_block.text(v2);
        asm_block.addClass("sh_asm link" + k2);
        return asm_code.append(asm_block);
      });
    });
    
    c_codecode.find("pre").click(function() {
      var el, first, k2;
      link(asm_code, c_codecode, this, true);
      k2 = $(this).data("id") + 1;
      el = this;
      first = $(".link" + k2).first();
      if (first.length > 0) {
        return asm_code.animate({
          scrollTop: first.offset().top - asm_code.offset().top + asm_code.scrollTop()
        }, 300);
      }
    });
  }
  
  if (c_codecode != null) {
    c_codecode.find("pre").hover(function() {
      return link(asm_code, c_codecode, this, false);
    }, function() {
      codeb = null;
      $(".glow").removeClass("glow");
      $("#connection").remove();
    });
  }
  
  sh_highlightDocument();
  $("#compile").button('reset');
  return $('html, body').animate({
    scrollTop: $("#code").offset().top - 10
  }, 380);
};

updateCompileString = function() {
  var compilestring = '';
  compilestring += $("input[name=arm]").is(":checked") ? "arm-linux-gnueabi-g++-4.6 " : "gcc ";
  compilestring += $("input[name='intel_asm']").is(":checked") ? "-masm=intel " : "";
  compilestring += "-std=" + $("select[name='standard']").val() + " ";
  compilestring += "-c ";
  compilestring += $("input[name='optimize']").is(":checked") ? "-O2 " : "";
  compilestring += "-Wa,-ald -g ";
  compilestring += "myCode." + $("input[name=language]:checked").val();

  $('#compilation_string').html(compilestring);
};

$(function() {
  // 自动保存和恢复代码
  var CODE_STORAGE_KEY = 'cpp_assembly_code';
  var HISTORY_STORAGE_KEY = 'cpp_assembly_history';
  var saveTimeout;
  var maxHistoryItems = 20; // 最大历史记录数量
  
  // 编译历史记录功能
  function addToHistory(code, asmCode, timestamp) {
    var history = JSON.parse(localStorage.getItem(HISTORY_STORAGE_KEY) || '[]');
    
    // 检查是否已有相同代码的记录
    var existingIndex = history.findIndex(function(item) {
      return item.code === code;
    });
    
    // 如果存在，移除旧记录
    if (existingIndex !== -1) {
      history.splice(existingIndex, 1);
    }
    
    // 添加新记录
    history.unshift({
      code: code,
      asmCode: asmCode,
      timestamp: timestamp || new Date().toISOString()
    });
    
    // 限制历史记录数量
    if (history.length > maxHistoryItems) {
      history = history.slice(0, maxHistoryItems);
    }
    
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
  }
  
  function getHistory() {
    return JSON.parse(localStorage.getItem(HISTORY_STORAGE_KEY) || '[]');
  }
  
  function clearHistory() {
    localStorage.removeItem(HISTORY_STORAGE_KEY);
    updateHistoryDropdown();
    showNotification("History cleared!");
  }
  
  function updateHistoryDropdown() {
    var history = getHistory();
    var dropdown = $("#historyDropdown .dropdown-menu");
    
    dropdown.empty();
    
    if (history.length === 0) {
      dropdown.append("<li><a href=\"#\" class=\"disabled\">No history</a></li>");
      return;
    }
    
    history.forEach(function(item, index) {
      var date = new Date(item.timestamp);
      var dateStr = date.toLocaleString();
      var codePreview = item.code.substring(0, 50) + (item.code.length > 50 ? '...' : '');
      
      var li = $("<li><a href=\"#\" data-index=\"" + index + "\"><strong>" + dateStr + "</strong><br><code style=\"font-size: 11px;\">" + codePreview + "</code></a></li>");
      dropdown.append(li);
    });
    
    dropdown.append('<li class=\"divider\"></li>');
    dropdown.append('<li><a href=\"#\" id=\"clearHistory\">Clear History</a></li>');
    
    // 绑定历史记录点击事件
    dropdown.find('a[data-index]').click(function(e) {
      e.preventDefault();
      var index = $(this).data('index');
      var item = history[index];
      
      $("#ccode").val(item.code);
      updateCompileString();
      saveCode();
      
      // 自动编译
      $("#compile").click();
    });
    
    // 绑定清除历史记录事件
    $("#clearHistory").click(function(e) {
      e.preventDefault();
      if (confirm("Are you sure you want to clear all history?")) {
        clearHistory();
      }
    });
  }
  
  // 页面加载时恢复代码
  function restoreCode() {
    var savedCode = localStorage.getItem(CODE_STORAGE_KEY);
    if (savedCode && savedCode.trim() !== '') {
      $("#ccode").val(savedCode);
      updateCompileString();
    }
  }
  
  // 延迟保存代码到localStorage
  function saveCode() {
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(function() {
      var code = $("#ccode").val();
      if (code && code.trim() !== '') {
        localStorage.setItem(CODE_STORAGE_KEY, code);
      } else {
        localStorage.removeItem(CODE_STORAGE_KEY);
      }
    }, 1000); // 1秒延迟，避免频繁保存
  }
  
  // 初始化时恢复代码和历史记录
  restoreCode();
  updateHistoryDropdown();
  
  $("#fileselect").dropdown();
  $("#fileselect li a").click(function(event) {
    var lang, programm;
    event.preventDefault();
    $("#loadcode").button('loading');
    programm = $(this).data("programm");
    lang = $(this).data("lang");
    $("#lang_" + lang).attr("checked", "checked");
    return $.get("code/" + programm + ".html", function(data) {
      $("#ccode").val(data);
      saveCode(); // 加载示例代码后保存
      return $("#loadcode").button('reset');
    });
  });
  $("#compile").click(function(e) {
    $(this).button('loading');
    $.post("/compile", $("form").serialize(), function(response) {
      return render(response);
    });
    return false;
  });
  updateCompileString();
  $("#compilation-form").change(updateCompileString);
  
  // 监听代码输入变化并保存
  $("#ccode").on('input', function() {
    updateCompileString();
    saveCode();
  });
  
  // 添加键盘快捷键
  $(document).keydown(function(e) {
    // Ctrl+Enter 编译代码
    if (e.ctrlKey && e.keyCode === 13) {
      e.preventDefault();
      $("#compile").click();
    }
    
    // Ctrl+Shift+C 复制C/C++代码
    if (e.ctrlKey && e.shiftKey && e.keyCode === 67) {
      e.preventDefault();
      try {
        var textArea = $("<textarea style=\"position:fixed;top:0;left:0;width:2em;height:2em;padding:0;border:none;outline:none;boxShadow:none;\" id=\"copy-textarea\"></textarea>");
        textArea.val($("#ccode").val());
        $("body").append(textArea);
        textArea.select();
        var successful = document.execCommand("copy");
        textArea.remove();
        
        if (successful) {
          showNotification("C/C++ code copied to clipboard!");
        } else {
          alert("Failed to copy to clipboard. Please try again.");
        }
      } catch (err) {
        alert("Failed to copy to clipboard. Please try again.");
      }
    }
    
    // Ctrl+Shift+A 复制汇编代码
    if (e.ctrlKey && e.shiftKey && e.keyCode === 65) {
      e.preventDefault();
      var asmCodeBlocks = $("#code .span6 pre.sh_asm");
      
      if (asmCodeBlocks.length === 0) {
        showNotification("No assembly code to copy! Please compile first.");
        return;
      }
      
      try {
        var asmText = "";
        asmCodeBlocks.each(function() {
          asmText += $(this).text() + "\n";
        });
        
        var textArea = $("<textarea style=\"position:fixed;top:0;left:0;width:2em;height:2em;padding:0;border:none;outline:none;boxShadow:none;\" id=\"copy-textarea\"></textarea>");
        textArea.val(asmText);
        $("body").append(textArea);
        textArea.select();
        var successful = document.execCommand("copy");
        textArea.remove();
        
        if (successful) {
          showNotification("Assembly code copied to clipboard!");
        } else {
          alert("Failed to copy to clipboard. Please try again.");
        }
      } catch (err) {
        alert("Failed to copy to clipboard. Please try again.");
      }
    }
  });
  
  // 显示通知函数
  function showNotification(message) {
    var notification = $("<div class=\"notification\"><div class=\"alert alert-success alert-dismissible\"><button type=\"button\" class=\"close\" data-dismiss=\"alert\">&times;</button><strong>Success!</strong> " + message + "</div></div>");
    notification.css({
      "position": "fixed",
      "top": "20px",
      "right": "20px",
      "z-index": "10000",
      "max-width": "400px"
    });
    $("body").append(notification);
    
    // 3秒后自动隐藏通知
    setTimeout(function() {
      notification.fadeOut(300, function() {
        notification.remove();
      });
    }, 3000);
  }
});
