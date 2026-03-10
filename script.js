let currentAlignment = 'left';

document.addEventListener('DOMContentLoaded', () => {
    
    // Initialize Preview and Code
    updatePreview();

    // 1. Text Inputs Listener
    const textInputIds = ['mainTitle', 'subtitle'];
    textInputIds.forEach(id => {
        document.getElementById(id).addEventListener('input', updatePreview);
    });
    
    const bodyContent = document.getElementById('bodyContent');
    bodyContent.addEventListener('input', () => {
        updatePreview();
        updateToolbarState();
    });
    
    document.addEventListener('selectionchange', updateToolbarState);


    // 2. Color Syncing Listeners
    const bgColorSwatch = document.getElementById('bgColor');
    const bgColorText = document.getElementById('bgColorText');
    const textColorSwatch = document.getElementById('textColor');
    const textColorText = document.getElementById('textColorText');

    // Sync Background Color
    bgColorSwatch.addEventListener('input', (e) => {
        bgColorText.value = e.target.value;
        updatePreview();
    });
    bgColorText.addEventListener('input', (e) => {
        bgColorSwatch.value = e.target.value;
        updatePreview();
    });

    // Sync Text Color
    textColorSwatch.addEventListener('input', (e) => {
        textColorText.value = e.target.value;
        updatePreview();
    });
    textColorText.addEventListener('input', (e) => {
        textColorSwatch.value = e.target.value;
        updatePreview();
    });

    // 3. Alignment Listeners
    const alignments = ['left', 'center', 'right', 'justify'];
    alignments.forEach(align => {
        document.getElementById(`align-${align}`).addEventListener('click', () => {
            setAlignment(align);
        });
    });

    // 4. Toolbar Button Listeners
    document.querySelectorAll('.toolbar-btn').forEach(button => {
        button.addEventListener('click', (e) => {
            e.preventDefault();
            const command = button.dataset.command;
            document.execCommand(command, false, null);
            updateToolbarState();
            bodyContent.focus();
        });
    });

    // 5. Action Buttons
    document.getElementById('btnCancel').addEventListener('click', () => {
        showToast('Changes discarded.');
    });
    
    document.getElementById('btnSave').addEventListener('click', () => {
        showToast('Successfully saved and uploaded.');
    });

    document.getElementById('btnCopyCode').addEventListener('click', copyCode);
    document.getElementById('btnDownloadCode').addEventListener('click', downloadCode);
});

// Update active states on alignment buttons
function setAlignment(align) {
    currentAlignment = align;
    document.querySelectorAll('.segment-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.getElementById(`align-${align}`).classList.add('active');
    updatePreview();
}

function updateToolbarState() {
    document.querySelectorAll('.toolbar-btn').forEach(button => {
        const command = button.dataset.command;
        if (document.queryCommandState(command)) {
            button.classList.add('active');
        } else {
            button.classList.remove('active');
        }
    });
}

// Main function to update UI
function updatePreview() {
    const mainTitle = document.getElementById('mainTitle').value;
    const subtitle = document.getElementById('subtitle').value;
    const bgColor = document.getElementById('bgColor').value;
    const textColor = document.getElementById('textColor').value;
    const bodyContent = document.getElementById('bodyContent').innerHTML;

    // The raw HTML snippet for the bottom Code Box
    const snippetHtml = generateSnippet(mainTitle, subtitle, bgColor, textColor, bodyContent);
    
    // The wrapped HTML to make the iFrame look nice
    const iframeHtml = wrapForIframe(snippetHtml);

    // Inject into iframe
    const iframe = document.getElementById('previewFrame');
    const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
    iframeDoc.open();
    iframeDoc.write(iframeHtml);
    iframeDoc.close();

    // Inject code into dark panel
    const codeDisplay = document.getElementById('codeDisplay');
    codeDisplay.innerHTML = syntaxHighlight(snippetHtml);
}

// Generates the exact <div> snippet shown in the image mockup
function generateSnippet(title, subtitle, bgColor, textColor, content) {
    let html = `<div class="hinn-portal-wrapper" style="background-color: ${bgColor}; color: ${textColor}; text-align: ${currentAlignment};">`;
    
    if (title.trim()) {
        html += `\n  <h1 class="hinn-main-title">${escapeHtml(title)}</h1>`;
    }
    
    if (subtitle.trim()) {
        html += `\n  <h3 class="hinn-subtitle" style="opacity: 0.8; font-weight: normal; margin-top: 8px;">${escapeHtml(subtitle)}</h3>`;
    }
    
    if (content.trim()) {
        // Content is already HTML from contenteditable
        html += `\n  <div class="hinn-body-content" style="margin-top: 24px; line-height: 1.6;">\n    ${content}\n  </div>`;
    }
    
    html += `\n</div>`;
    return html;
}

// Wraps the snippet with base styles so it looks nice in the iframe preview
function wrapForIframe(snippet) {
    return `<!DOCTYPE html>
<html>
<head>
  <style>
    body {
      margin: 0;
      padding: 40px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }
    .hinn-main-title { margin: 0; font-size: 32px; font-weight: 700; }
    .hinn-subtitle { margin: 0; font-size: 20px; color: #666; }
    /* The body content styles are now handled by the content itself */
  </style>
</head>
<body>
  ${snippet}
</body>
</html>`;
}

// Custom syntax highlighting matching the dark theme in image
function syntaxHighlight(code) {
    let formatted = code
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
        
    // Highlight Strings (attributes)
    formatted = formatted.replace(/(".*?")/g, '<span class="string">$1</span>');
    // Highlight Tags
    formatted = formatted.replace(/(&lt;\/?[\w-]+)/g, '<span class="tag">$1</span>');
    // Highlight closing brackets of tags
    formatted = formatted.replace(/(&gt;)/g, '<span class="tag">&gt;</span>');
    // Highlight class/style attributes specifically
    formatted = formatted.replace(/([a-zA-Z\-]+)(?=\=)/g, '<span class="attr">$1</span>');

    return formatted;
}

// Utility HTML escape
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Copy Action
function copyCode() {
    const mainTitle = document.getElementById('mainTitle').value;
    const subtitle = document.getElementById('subtitle').value;
    const bgColor = document.getElementById('bgColor').value;
    const textColor = document.getElementById('textColor').value;
    const bodyContent = document.getElementById('bodyContent').innerHTML;

    const html = generateSnippet(mainTitle, subtitle, bgColor, textColor, bodyContent);
    
    navigator.clipboard.writeText(html).then(() => {
        showToast('Code copied to clipboard');
    }).catch(err => {
        showToast('Failed to copy');
    });
}

// Download Action
function downloadCode() {
    const mainTitle = document.getElementById('mainTitle').value;
    const subtitle = document.getElementById('subtitle').value;
    const bgColor = document.getElementById('bgColor').value;
    const textColor = document.getElementById('textColor').value;
    const bodyContent = document.getElementById('bodyContent').innerHTML;

    const html = generateSnippet(mainTitle, subtitle, bgColor, textColor, bodyContent);
    
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hinn-portal-snippet.html';
    a.click();
    URL.revokeObjectURL(url);
    
    showToast('Download started');
}

// Simple Toast UI
function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}