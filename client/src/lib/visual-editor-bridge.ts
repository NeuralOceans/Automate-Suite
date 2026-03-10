export function getEditorBridgeScript() {
  return `
<script id="agentive-editor-bridge">
(function() {
  var selectedEl = null;
  var highlightOverlay = null;
  var dragState = null;
  var editMode = true;

  function createOverlay() {
    if (highlightOverlay) return highlightOverlay;
    highlightOverlay = document.createElement('div');
    highlightOverlay.id = 'agentive-highlight-overlay';
    highlightOverlay.style.cssText = 'position:absolute;pointer-events:none;border:2px solid #6366f1;background:rgba(99,102,241,0.08);z-index:99998;transition:all 0.15s ease;display:none;border-radius:4px;';
    document.body.appendChild(highlightOverlay);
    return highlightOverlay;
  }

  function createDragHandles(section) {
    var existing = section.querySelector('.agentive-drag-handle');
    if (existing) return;
    var handle = document.createElement('div');
    handle.className = 'agentive-drag-handle';
    handle.style.cssText = 'position:absolute;top:4px;left:50%;transform:translateX(-50%);background:#6366f1;color:white;padding:2px 12px;border-radius:0 0 6px 6px;font-size:11px;font-family:system-ui;cursor:grab;z-index:99999;display:flex;align-items:center;gap:6px;opacity:0;transition:opacity 0.2s;';
    handle.innerHTML = '<span style="cursor:grab;">&#8942;&#8942;</span> <span>' + getSectionLabel(section) + '</span>';
    handle.setAttribute('draggable', 'true');
    section.style.position = section.style.position || 'relative';
    section.appendChild(handle);

    section.addEventListener('mouseenter', function() { handle.style.opacity = '1'; });
    section.addEventListener('mouseleave', function() { if (!dragState) handle.style.opacity = '0'; });

    handle.addEventListener('dragstart', function(e) {
      dragState = { el: section, index: getSectionIndex(section) };
      section.style.opacity = '0.5';
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', '');
    });
    handle.addEventListener('dragend', function() {
      if (dragState) dragState.el.style.opacity = '1';
      dragState = null;
      removePlaceholders();
    });

    section.addEventListener('dragover', function(e) {
      if (!dragState || dragState.el === section) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      var rect = section.getBoundingClientRect();
      var mid = rect.top + rect.height / 2;
      removePlaceholders();
      var placeholder = document.createElement('div');
      placeholder.className = 'agentive-drop-placeholder';
      placeholder.style.cssText = 'height:4px;background:#6366f1;margin:2px 0;border-radius:2px;';
      if (e.clientY < mid) {
        section.parentNode.insertBefore(placeholder, section);
      } else {
        section.parentNode.insertBefore(placeholder, section.nextSibling);
      }
    });

    section.addEventListener('drop', function(e) {
      e.preventDefault();
      if (!dragState || dragState.el === section) return;
      var placeholder = document.querySelector('.agentive-drop-placeholder');
      if (placeholder) {
        placeholder.parentNode.insertBefore(dragState.el, placeholder);
        placeholder.remove();
      }
      dragState.el.style.opacity = '1';
      dragState = null;
      notifyHtmlChanged();
    });
  }

  function removePlaceholders() {
    document.querySelectorAll('.agentive-drop-placeholder').forEach(function(p) { p.remove(); });
  }

  function getSectionLabel(el) {
    var tag = el.tagName.toLowerCase();
    var id = el.id ? '#' + el.id : '';
    var cls = el.className ? '.' + el.className.split(' ')[0] : '';
    if (tag === 'header' || tag === 'nav') return 'Header';
    if (tag === 'footer') return 'Footer';
    if (tag === 'main') return 'Main';
    if (tag === 'section') return 'Section' + id + cls;
    return tag + id;
  }

  function getSections() {
    var body = document.body;
    var sections = [];
    var children = body.children;
    for (var i = 0; i < children.length; i++) {
      var child = children[i];
      if (child.id === 'agentive-highlight-overlay' || child.id === 'agentive-chatbot-widget' || child.id === 'agentive-editor-bridge' || child.tagName === 'SCRIPT' || child.className && child.className.indexOf && child.className.indexOf('agentive-') >= 0) continue;
      sections.push(child);
    }
    return sections;
  }

  function getSectionIndex(el) {
    var sections = getSections();
    for (var i = 0; i < sections.length; i++) {
      if (sections[i] === el) return i;
    }
    return -1;
  }

  function getElementPath(el) {
    var path = [];
    var current = el;
    while (current && current !== document.body) {
      var tag = current.tagName.toLowerCase();
      var index = 0;
      var sibling = current;
      while ((sibling = sibling.previousElementSibling)) {
        if (sibling.tagName === current.tagName) index++;
      }
      path.unshift(tag + (index > 0 ? ':nth-of-type(' + (index + 1) + ')' : ''));
      current = current.parentElement;
    }
    return path.join(' > ');
  }

  function getComputedStyles(el) {
    var cs = window.getComputedStyle(el);
    return {
      backgroundColor: cs.backgroundColor,
      color: cs.color,
      fontSize: cs.fontSize,
      fontFamily: cs.fontFamily,
      fontWeight: cs.fontWeight,
      textAlign: cs.textAlign,
      padding: cs.padding,
      paddingTop: cs.paddingTop,
      paddingBottom: cs.paddingBottom,
      paddingLeft: cs.paddingLeft,
      paddingRight: cs.paddingRight,
      margin: cs.margin,
      marginTop: cs.marginTop,
      marginBottom: cs.marginBottom,
      borderRadius: cs.borderRadius,
      border: cs.border,
      borderColor: cs.borderColor,
      borderWidth: cs.borderWidth,
      boxShadow: cs.boxShadow,
      opacity: cs.opacity,
      lineHeight: cs.lineHeight,
      letterSpacing: cs.letterSpacing,
      display: cs.display,
      width: cs.width,
      height: cs.height,
      backgroundImage: cs.backgroundImage,
    };
  }

  function getElementInfo(el) {
    var tag = el.tagName.toLowerCase();
    var isSection = getSections().indexOf(el) >= 0;
    var type = 'element';
    if (isSection) type = 'section';
    else if (tag === 'img') type = 'image';
    else if (tag === 'a') type = 'link';
    else if (tag === 'button' || (tag === 'a' && el.classList.contains('btn'))) type = 'button';
    else if (['h1','h2','h3','h4','h5','h6'].indexOf(tag) >= 0) type = 'heading';
    else if (tag === 'p' || tag === 'span' || tag === 'li') type = 'text';
    else if (tag === 'input' || tag === 'textarea' || tag === 'select') type = 'form-field';

    return {
      type: type,
      tag: tag,
      path: getElementPath(el),
      sectionIndex: isSection ? getSectionIndex(el) : getSectionIndex(findParentSection(el)),
      text: el.textContent ? el.textContent.substring(0, 100) : '',
      src: el.src || '',
      href: el.href || '',
      styles: getComputedStyles(el),
      id: el.id || '',
      className: el.className || '',
      innerHTML: isSection ? '' : el.outerHTML.substring(0, 500),
    };
  }

  function findParentSection(el) {
    var sections = getSections();
    var current = el;
    while (current && current !== document.body) {
      if (sections.indexOf(current) >= 0) return current;
      current = current.parentElement;
    }
    return null;
  }

  function positionOverlay(el) {
    var overlay = createOverlay();
    var rect = el.getBoundingClientRect();
    var scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    var scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
    overlay.style.top = (rect.top + scrollTop - 2) + 'px';
    overlay.style.left = (rect.left + scrollLeft - 2) + 'px';
    overlay.style.width = (rect.width + 4) + 'px';
    overlay.style.height = (rect.height + 4) + 'px';
    overlay.style.display = 'block';
  }

  function notifyParent(type, data) {
    window.parent.postMessage({ source: 'agentive-editor', type: type, data: data }, '*');
  }

  function notifyHtmlChanged() {
    var html = document.documentElement.outerHTML;
    html = cleanEditorArtifacts(html);
    notifyParent('html-changed', { html: html });
  }

  function cleanEditorArtifacts(html) {
    var parser = new DOMParser();
    var doc = parser.parseFromString(html, 'text/html');
    doc.querySelectorAll('#agentive-highlight-overlay, .agentive-drag-handle, .agentive-drop-placeholder, #agentive-editor-bridge, [contenteditable]').forEach(function(el) {
      if (el.id === 'agentive-editor-bridge' || el.id === 'agentive-highlight-overlay' || el.classList.contains('agentive-drag-handle') || el.classList.contains('agentive-drop-placeholder')) {
        el.remove();
      } else if (el.hasAttribute('contenteditable')) {
        el.removeAttribute('contenteditable');
        el.style.outline = '';
      }
    });
    return '<!DOCTYPE html>' + doc.documentElement.outerHTML;
  }

  document.addEventListener('click', function(e) {
    if (!editMode) return;
    if (e.target.closest('.agentive-drag-handle')) return;
    e.preventDefault();
    e.stopPropagation();
    selectedEl = e.target;
    positionOverlay(selectedEl);
    notifyParent('element-selected', getElementInfo(selectedEl));
  }, true);

  document.addEventListener('dblclick', function(e) {
    if (!editMode) return;
    var el = e.target;
    var tag = el.tagName.toLowerCase();
    if (['p','span','h1','h2','h3','h4','h5','h6','a','li','td','th','label','button'].indexOf(tag) >= 0) {
      e.preventDefault();
      e.stopPropagation();
      el.setAttribute('contenteditable', 'true');
      el.style.outline = '2px solid #6366f1';
      el.style.outlineOffset = '2px';
      el.focus();

      var exitEdit = function() {
        el.removeAttribute('contenteditable');
        el.style.outline = '';
        el.style.outlineOffset = '';
        el.removeEventListener('blur', exitEdit);
        el.removeEventListener('keydown', handleKey);
        notifyHtmlChanged();
        notifyParent('text-edited', { path: getElementPath(el), text: el.textContent });
      };

      var handleKey = function(e) {
        if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) {
          e.preventDefault();
          el.blur();
        }
      };

      el.addEventListener('blur', exitEdit);
      el.addEventListener('keydown', handleKey);
    }
  }, true);

  document.addEventListener('mouseover', function(e) {
    if (!editMode || e.target === selectedEl) return;
    if (e.target.closest('.agentive-drag-handle') || e.target.id === 'agentive-highlight-overlay') return;
    var el = e.target;
    if (el === document.body || el === document.documentElement) return;
  }, true);

  window.addEventListener('message', function(e) {
    if (!e.data || e.data.source !== 'agentive-editor-parent') return;
    var msg = e.data;

    if (msg.type === 'apply-style') {
      if (!selectedEl) return;
      var styles = msg.data.styles;
      for (var prop in styles) {
        if (styles.hasOwnProperty(prop)) {
          selectedEl.style[prop] = styles[prop];
        }
      }
      positionOverlay(selectedEl);
      notifyHtmlChanged();
      notifyParent('element-selected', getElementInfo(selectedEl));
    }

    if (msg.type === 'delete-section') {
      var sections = getSections();
      var idx = msg.data.sectionIndex;
      if (sections[idx]) {
        sections[idx].remove();
        selectedEl = null;
        if (highlightOverlay) highlightOverlay.style.display = 'none';
        notifyHtmlChanged();
        notifyParent('element-deselected', {});
      }
    }

    if (msg.type === 'delete-element') {
      if (selectedEl && selectedEl !== document.body && selectedEl !== document.documentElement && !selectedEl.id?.startsWith('agentive-')) {
        selectedEl.remove();
        selectedEl = null;
        if (highlightOverlay) highlightOverlay.style.display = 'none';
        notifyHtmlChanged();
        notifyParent('element-deselected', {});
      }
    }

    if (msg.type === 'insert-section') {
      var sections = getSections();
      var idx = msg.data.insertIndex;
      var html = msg.data.html;
      var temp = document.createElement('div');
      temp.innerHTML = html;
      var newSection = temp.firstElementChild;
      if (newSection) {
        if (idx >= 0 && idx < sections.length) {
          sections[idx].parentNode.insertBefore(newSection, sections[idx]);
        } else {
          var lastSection = sections[sections.length - 1];
          if (lastSection) {
            lastSection.parentNode.insertBefore(newSection, lastSection.nextSibling);
          } else {
            document.body.appendChild(newSection);
          }
        }
        initSections();
        notifyHtmlChanged();
      }
    }

    if (msg.type === 'replace-html') {
      var parser = new DOMParser();
      var newDoc = parser.parseFromString(msg.data.html, 'text/html');
      document.body.innerHTML = newDoc.body.innerHTML;
      selectedEl = null;
      highlightOverlay = null;
      initSections();
      notifyParent('element-deselected', {});
      var secs = getSections();
      var sectionInfos = secs.map(function(s, i) {
        return { index: i, label: getSectionLabel(s), tag: s.tagName.toLowerCase() };
      });
      notifyParent('sections-list', { sections: sectionInfos });
    }

    if (msg.type === 'replace-image') {
      if (selectedEl && selectedEl.tagName === 'IMG') {
        selectedEl.src = msg.data.src;
        notifyHtmlChanged();
      }
    }

    if (msg.type === 'select-by-path') {
      var el = document.querySelector(msg.data.path);
      if (el) {
        selectedEl = el;
        positionOverlay(el);
        notifyParent('element-selected', getElementInfo(el));
      }
    }

    if (msg.type === 'deselect') {
      selectedEl = null;
      if (highlightOverlay) highlightOverlay.style.display = 'none';
      notifyParent('element-deselected', {});
    }

    if (msg.type === 'get-sections') {
      var sections = getSections();
      var sectionInfos = sections.map(function(s, i) {
        return { index: i, label: getSectionLabel(s), tag: s.tagName.toLowerCase() };
      });
      notifyParent('sections-list', { sections: sectionInfos });
    }

    if (msg.type === 'set-full-html') {
      document.open();
      document.write(msg.data.html);
      document.close();
    }

    if (msg.type === 'move-section') {
      var sections = getSections();
      var fromIdx = msg.data.fromIndex;
      var toIdx = msg.data.toIndex;
      if (sections[fromIdx] && sections[toIdx]) {
        var moving = sections[fromIdx];
        var target = sections[toIdx];
        if (fromIdx < toIdx) {
          target.parentNode.insertBefore(moving, target.nextSibling);
        } else {
          target.parentNode.insertBefore(moving, target);
        }
        initSections();
        notifyHtmlChanged();
      }
    }
  });

  function initSections() {
    getSections().forEach(function(section) {
      createDragHandles(section);
    });
  }

  window.addEventListener('scroll', function() {
    if (selectedEl) positionOverlay(selectedEl);
  });
  window.addEventListener('resize', function() {
    if (selectedEl) positionOverlay(selectedEl);
  });

  setTimeout(function() {
    initSections();
    notifyParent('editor-ready', { sectionCount: getSections().length });
  }, 300);
})();
</script>`;
}
