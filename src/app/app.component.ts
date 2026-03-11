import { AfterViewInit, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { QuillModule } from 'ngx-quill';
import Quill from 'quill';
import QuillBetterTable from 'quill-better-table';

Quill.register({ 'modules/better-table': QuillBetterTable }, true);

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, QuillModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements AfterViewInit {
  mainTitle = '';
  postedDate = '';
  titleColor = '#dc2626';
  textColor = '#000000';
  textColorText = '#000000';
  bodyContent = '';
  private quillInstance?: Quill;

  quillConfig = {
    toolbar: {
      container: [
        ['bold', 'italic', 'underline'],
        [{ list: 'ordered' }, { list: 'bullet' }],
        [{ align: [] }],
        ['link'],
        ['table'],
        ['clean']
      ],
      handlers: {
        table: () => this.insertTable()
      }
    },
    table: false,
    'better-table': {},
    keyboard: {
      bindings: QuillBetterTable.keyboardBindings
    }
  };

  previewHtml: SafeHtml = '';
  snippetHtml = '';

  toastMessage = '';
  toastVisible = false;

  constructor(private sanitizer: DomSanitizer) {}

  ngAfterViewInit(): void {
    this.updateDerived();
  }

  onTextInput(): void {
    this.updateDerived();
  }

  onQuillContentChanged(value: string): void {
    this.bodyContent = value || '';
    this.updateDerived();
  }

  onEditorCreated(editor: Quill): void {
    this.quillInstance = editor;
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
    navigator.clipboard.writeText(this.snippetHtml).then(
      () => this.showToast('Code copied to clipboard'),
      () => this.showToast('Failed to copy')
    );
  }

  downloadCode(): void {
    const blob = new Blob([this.snippetHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hinn-portal-snippet.html';
    a.click();
    URL.revokeObjectURL(url);
    this.showToast('Download started');
  }

  private insertTable(): void {
    if (!this.quillInstance) {
      return;
    }
    const tableModule = this.quillInstance.getModule('better-table') as { insertTable?: (r: number, c: number) => void };
    if (tableModule && typeof tableModule.insertTable === 'function') {
      tableModule.insertTable(3, 3);
    }
  }

  private updateDerived(): void {
    const snippet = this.generateSnippet(
      this.mainTitle,
      this.postedDate,
      this.textColor,
      this.bodyContent
    );

    const fullDocument = this.wrapForIframe(snippet);
    this.snippetHtml = fullDocument;
    this.previewHtml = this.sanitizer.bypassSecurityTrustHtml(fullDocument);
  }

  private generateSnippet(
    title: string,
    postedDate: string,
    textColor: string,
    content: string
  ): string {
    const lines: string[] = [];
    lines.push(`<div class="hinn-portal-wrapper" style="color: ${textColor};">`);

    if (title.trim()) {
      lines.push(`  <h1 class="hinn-main-title" style="color: ${this.titleColor}; text-align: center;">`);
      lines.push(`    ${this.escapeHtml(title)}`);
      lines.push(`  </h1>`);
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
    a { color: #0b5cbf; text-decoration: underline; }
    .ql-align-center { text-align: center; }
    .ql-align-right { text-align: right; }
    .ql-align-justify { text-align: justify; }
    .ql-align-left { text-align: left; }
${tableStyles}
  </style>
</head>
<body>
  ${snippet}
</body>
</html>`;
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

  private isValidHexColor(value: string): boolean {
    return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim());
  }
}
