import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return 'Never'
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const fetcher = (...args: [any]) =>
  fetch(...args).then((res) => res.json());

export function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36)
}

/**
 * Replaces {{.variable}} placeholders in the HTML with values from the data object.
 * @param html The HTML string with {{.variable}} placeholders
 * @param data The data object with variable values
 * @returns The HTML string with variables replaced
 */
export function replaceTemplateVariables(html: string, data: Record<string, any>): string {
  if (!html) return '';
  // Build a case-insensitive map of data keys
  const lowerData: Record<string, any> = {};
  for (const k in data) {
    if (Object.prototype.hasOwnProperty.call(data, k)) {
      lowerData[k.toLowerCase()] = data[k];
    }
  }
  return html.replace(/{{\s*\.(\w+)\s*}}/gi, (_, key) => {
    const value = lowerData[key.toLowerCase()];
    return value != null ? String(value) : '';
  });
}

/**
 * Assembles the full HTML email from content, background, and header/footer settings.
 * @param params Object containing content, background, and headerFooter
 * @returns The full HTML email string
 */
export function assembleEmailHtml({
  content,
  background,
  headerFooter,
}: {
  content: string;
  background: {
    bodyBgColor: string;
    containerBgColor: string;
    headerBgColor: string;
    contentBgColor: string;
    footerBgColor: string;
    maxWidth: string;
  };
  headerFooter: any; // Use your actual type if available
}): string {
  // Build header HTML
  let headerHtml = '';
  if (headerFooter?.headerEnabled) {
    headerHtml = `<div style="background-color: ${background.headerBgColor}; padding: 24px 10px; text-align: center;">
      ${headerFooter.headerLogo ? `<img src="${headerFooter.headerLogo}" alt="Logo" style="max-width: ${headerFooter.headerLogoWidth || 200}px; max-height: 80px;" />` : ''}
      ${headerFooter.headerContent ? `<div style="color: ${headerFooter.headerTextColor || '#FFFFFF'}; font-size: 22px; font-weight: bold;">${headerFooter.headerContent}</div>` : ''}
    </div>`;
  }

  // Build footer HTML
  let footerHtml = '';
  if (headerFooter?.footerEnabled) {
    footerHtml = `<div style="background-color: ${background.footerBgColor}; padding: 20px 10px; text-align: center;">
      ${headerFooter.footerContent ? `<div style="color: ${headerFooter.footerTextColor || '#FFFFFF'};">${headerFooter.footerContent}</div>` : ''}
      <!-- Add more footer fields as needed -->
    </div>`;
  }

  // Build main content
  const mainContent = `<div style="padding: 40px 20px; background-color: ${background.contentBgColor};">${content}</div>`;

  // Assemble full HTML
  return `
    <!DOCTYPE html>
    <html>
      <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: ${background.bodyBgColor};">
        <div style="width: 100%; margin: 0 auto; background-color: ${background.bodyBgColor};">
          <div style="max-width: ${background.maxWidth}; margin: 0 auto; background-color: ${background.containerBgColor};">
            ${headerHtml}
            ${mainContent}
            ${footerHtml}
          </div>
        </div>
      </body>
    </html>
  `;
}