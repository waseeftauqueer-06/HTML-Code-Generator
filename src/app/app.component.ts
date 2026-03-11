import { AfterViewInit, Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements AfterViewInit {
  mainTitle = '';
  subtitle = '';
  titleColor = '#dc2626';
  postedDate = '';

  textColor = '#000000';
  textColorText = '#000000';
  highlightColor = '#fff3a0';
  inlineTextColor = '#0b5cbf';

  currentAlignment: 'left' | 'center' | 'right' | 'justify' = 'left';

  bodyContent = '';

  previewHtml: SafeHtml = '';
  snippetHtml = '';
  private rawSnippet = '';

  toastMessage = '';
  toastVisible = false;

  toolbarState = {
    bold: false,
    italic: false,
    underline: false,
    insertUnorderedList: false
  };

  @ViewChild('bodyContentEl', { static: true })
  bodyContentEl!: ElementRef<HTMLDivElement>;

  constructor(private sanitizer: DomSanitizer) {}

  ngAfterViewInit(): void {
    this.updateDerived();
    this.updateToolbarState();
  }

  onTextInput(): void {
    this.updateDerived();
  }

  onBodyInput(event: Event): void {
    const target = event.target as HTMLDivElement;
    this.bodyContent = target.innerHTML;
    this.updateDerived();
    this.updateToolbarState();
  }

  onTextColorSwatchChange(value: string): void {
    this.textColor = value;
    this.textColorText = value;
    this.updateDerived();
  }

  onTextColorTextChange(value: string): void {
    this.textColorText = value;
    if (this.isValidHexColor(value)) {
      this.textColor = value;
      this.updateDerived();
    }
  }

  setAlignment(align: 'left' | 'center' | 'right' | 'justify'): void {
    this.currentAlignment = align;
    this.updateDerived();
  }

  applyCommand(command: 'bold' | 'italic' | 'underline' | 'insertUnorderedList'): void {
    document.execCommand(command, false, undefined);
    this.syncBodyContentFromDom();
    this.updateToolbarState();
  }

  applyHighlight(): void {
    document.execCommand('hiliteColor', false, this.highlightColor);
    this.syncBodyContentFromDom();
    this.updateToolbarState();
  }

  applyInlineTextColor(): void {
    document.execCommand('foreColor', false, this.inlineTextColor);
    this.syncBodyContentFromDom();
    this.updateToolbarState();
  }

  cancel(): void {
    this.showToast('Changes discarded.');
  }

  save(): void {
    this.showToast('Successfully saved and uploaded.');
  }

  clearAll(): void {
    this.mainTitle = '';
    this.postedDate = '';
    this.bodyContent = '';
    this.updateDerived();
    this.showToast('Cleared all fields.');
  }

  copyCode(): void {
    const html = this.snippetHtml;
    navigator.clipboard.writeText(html).then(
      () => this.showToast('Code copied to clipboard'),
      () => this.showToast('Failed to copy')
    );
  }

  copyCodeFromPanel(event: ClipboardEvent): void {
    if (!event.clipboardData) {
      this.copyCode();
      event.preventDefault();
      return;
    }
    event.clipboardData.setData('text/plain', this.snippetHtml);
    event.preventDefault();
    this.showToast('Code copied to clipboard');
  }

  downloadCode(): void {
    const html = this.snippetHtml;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hinn-portal-snippet.html';
    a.click();
    URL.revokeObjectURL(url);
    this.showToast('Download started');
  }

  @HostListener('document:selectionchange')
  onSelectionChange(): void {
    if (this.isSelectionInBodyContent()) {
      this.updateToolbarState();
    }
  }

  private updateDerived(): void {
    const snippet = this.generateSnippet(
      this.mainTitle,
      this.subtitle,
      this.postedDate,
      this.textColor,
      this.bodyContent
    );

    this.rawSnippet = snippet;
    const fullDocument = this.wrapForIframe(snippet);
    this.snippetHtml = fullDocument;
    this.previewHtml = this.sanitizer.bypassSecurityTrustHtml(fullDocument);
  }

  private generateSnippet(
    title: string,
    subtitle: string,
    postedDate: string,
    textColor: string,
    content: string
  ): string {
    const lines: string[] = [];
    lines.push(
      `<div class="hinn-portal-wrapper" style="color: ${textColor}; text-align: ${this.currentAlignment};">`
    );

    if (title.trim()) {
      lines.push(`  <h1 class="hinn-main-title" style="color: ${this.titleColor}; text-align: center;">`);
      lines.push(`    ${this.escapeHtml(title)}`);
      lines.push(`  </h1>`);
    }

    if (subtitle.trim()) {
      lines.push(
        `  <h3 class="hinn-subtitle" style="opacity: 0.8; font-weight: normal; margin-top: 8px;">`
      );
      lines.push(`    ${this.escapeHtml(subtitle)}`);
      lines.push(`  </h3>`);
    }

    if (postedDate.trim()) {
      const formattedDate = this.formatPostedDate(postedDate);
      lines.push(
        `  <div class="hinn-posted-date" style="margin-top: 12px; font-size: 14px; opacity: 0.8; text-align: center;">`
      );
      lines.push(`    Posted ${formattedDate}`);
      lines.push(`  </div>`);
    }

    if (content.trim()) {
      const linkedContent = this.linkifyHtml(content);
      lines.push(`  <div class="hinn-body-content" style="margin-top: 24px; line-height: 1.6;">`);
      lines.push(`    ${linkedContent}`);
      lines.push(`  </div>`);
    }

    lines.push(`</div>`);
    return lines.join('\n');
  }

  private wrapForIframe(snippet: string): string {
    const includeTableStyles = /<table[\s>]/i.test(snippet);
    const tableStyles = includeTableStyles
      ? `
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 12px;
      font-size: 14px;
    }
    th, td {
      border: 1px solid #e5e7eb;
      padding: 8px 10px;
      text-align: left;
      vertical-align: top;
    }
    thead th {
      background: #f3f4f6;
      font-weight: 600;
    }
    tbody tr:nth-child(even) {
      background: #fafafa;
    }`
      : '';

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
    a { color: #0b5cbf; text-decoration: underline; }
${tableStyles}
  </style>
</head>
<body>
  ${snippet}
</body>
</html>`;
  }

  private formatPostedDate(value: string): string {
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) {
      return value;
    }
    const months = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December'
    ];
    const month = months[date.getMonth()];
    const day = date.getDate();
    const year = date.getFullYear();
    return `${month} ${day}, ${year}`;
  }

  private linkifyHtml(html: string): string {
    const tokens = html.split(/(<[^>]+>)/g);
    const urlRegex = /((https?:\/\/|www\.)[^\s<]+)/g;
    let inAnchor = false;

    return tokens
      .map((token) => {
        if (token.startsWith('<')) {
          if (/^<a\b/i.test(token)) {
            inAnchor = true;
          } else if (/^<\/a\b/i.test(token)) {
            inAnchor = false;
          }
          return token;
        }

        if (inAnchor) {
          return token;
        }

        return token.replace(urlRegex, (match) => {
          const href = match.startsWith('http') ? match : `https://${match}`;
          return `<a href="${href}" target="_blank" rel="noopener noreferrer" style="color: #0b5cbf; text-decoration: underline;">${match}</a>`;
        });
      })
      .join('');
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  private showToast(message: string): void {
    this.toastMessage = message;
    this.toastVisible = true;
    window.setTimeout(() => {
      this.toastVisible = false;
    }, 3000);
  }

  private updateToolbarState(): void {
    this.toolbarState = {
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
      insertUnorderedList: document.queryCommandState('insertUnorderedList')
    };
  }

  private syncBodyContentFromDom(): void {
    if (!this.bodyContentEl) {
      return;
    }
    this.bodyContent = this.bodyContentEl.nativeElement.innerHTML;
    this.updateDerived();
    this.bodyContentEl.nativeElement.focus();
  }

  private isSelectionInBodyContent(): boolean {
    if (!this.bodyContentEl) {
      return false;
    }
    const selection = document.getSelection();
    if (!selection || selection.rangeCount === 0) {
      return false;
    }
    const node = selection.anchorNode;
    return !!node && this.bodyContentEl.nativeElement.contains(node);
  }

  private isValidHexColor(value: string): boolean {
    return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim());
  }
}
