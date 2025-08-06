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
 * Replace template variables in HTML content with actual data values
 * @param html The HTML content containing template variables
 * @param data The data object containing variable values
 * @returns The HTML string with variables replaced
 */
export function replaceTemplateVariables(html: string, data: Record<string, any>): string {
  if (!html) return '';
  
  console.log('[replaceTemplateVariables] Input HTML length:', html.length);
  console.log('[replaceTemplateVariables] Available data keys:', Object.keys(data));
  console.log('[replaceTemplateVariables] Data values:', data);
  
  // Build a case-insensitive map of data keys
  const lowerData: Record<string, any> = {};
  for (const k in data) {
    if (Object.prototype.hasOwnProperty.call(data, k)) {
      lowerData[k.toLowerCase()] = data[k];
    }
  }
  
  console.log('[replaceTemplateVariables] Case-insensitive data keys:', Object.keys(lowerData));
  
  // Replace both {{contact.variable}} and {{.variable}} formats
  let result = html;
  
  // Find all variable patterns first for debugging
  const contactVariables = html.match(/{{\s*contact\.[a-zA-Z0-9_.-]+\s*}}/gi) || [];
  const dotVariables = html.match(/{{\s*\.[a-zA-Z0-9_.-]+\s*}}/gi) || [];
  
  console.log('[replaceTemplateVariables] Found contact.variable patterns:', contactVariables);
  console.log('[replaceTemplateVariables] Found .variable patterns:', dotVariables);
  
  // Replace {{contact.variable}} format
  result = result.replace(/{{\s*contact\.([a-zA-Z0-9_.-]+)\s*}}/gi, (match, key) => {
    const lowerKey = key.toLowerCase();
    const value = lowerData[lowerKey];
    
    console.log(`[replaceTemplateVariables] Replacing ${match} with key "${lowerKey}", found value:`, value);
    
    if (value != null) {
      return String(value);
    } else {
      // Try alternative key formats
      const alternatives = [
        data[key], // exact case match
        data[key.toLowerCase()], // lowercase
        data[key.toUpperCase()], // uppercase
        data[key.replace(/_/g, '')], // remove underscores
        data[key.replace(/_/g, '').toLowerCase()], // remove underscores + lowercase
        data[key.replace(/[._-]/g, '')], // remove dots, underscores, dashes
        data[key.replace(/[._-]/g, '').toLowerCase()], // clean + lowercase
      ];
      
      for (let i = 0; i < alternatives.length; i++) {
        if (alternatives[i] != null) {
          console.log(`[replaceTemplateVariables] Found alternative value for ${key}:`, alternatives[i]);
          return String(alternatives[i]);
        }
      }
      
      console.warn(`[replaceTemplateVariables] No value found for variable: ${key}`);
      return ''; // Return empty string for missing variables
    }
  });
  
  // Replace {{.variable}} format (for backward compatibility)
  result = result.replace(/{{\s*\.([a-zA-Z0-9_.-]+)\s*}}/gi, (match, key) => {
    const lowerKey = key.toLowerCase();
    const value = lowerData[lowerKey];
    
    console.log(`[replaceTemplateVariables] Replacing ${match} with key "${lowerKey}", found value:`, value);
    
    return value != null ? String(value) : '';
  });
  
  console.log('[replaceTemplateVariables] Replacement complete. Result length:', result.length);
  
  return result;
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
    console.log('[assembleEmailHtml] Footer enabled, building footer HTML');
    console.log('[assembleEmailHtml] Footer settings:', {
      footerContent: headerFooter.footerContent,
      footerShowSocialIcons: headerFooter.footerShowSocialIcons,
      footerShowAddress: headerFooter.footerShowAddress,
      footerShowUnsubscribe: headerFooter.footerShowUnsubscribe,
      footerCopyrightText: headerFooter.footerCopyrightText
    });
    
    footerHtml = `<div class="email-footer" style="background-color: ${background.footerBgColor}; padding: 20px 10px; text-align: center; color: ${headerFooter.footerTextColor || '#FFFFFF'};">
      ${headerFooter.footerContent ? `<div style="margin-bottom: 15px;">${headerFooter.footerContent}</div>` : ''}
      
      ${headerFooter.footerShowSocialIcons && headerFooter.footerSocialLinks?.length > 0 ? `
        <div style="margin-bottom: 15px;">
          ${headerFooter.footerSocialLinks
          .filter((link: any) => link.enabled)
          .map((link: any) => `
              <a href="${link.url}" target="_blank" rel="noopener noreferrer" class="social-icon" style="
                display: inline-block;
                margin: 0 10px;
                width: 24px;
                height: 24px;
                background-color: #FFFFFF;
                border-radius: 50%;
                text-align: center;
                line-height: 24px;
                text-decoration: none;
                color: #333333;
                font-weight: bold;
              ">
                ${link.platform.charAt(0).toUpperCase()}
              </a>
            `).join('')}
        </div>
      ` : ''}
      
      ${headerFooter.footerShowAddress && headerFooter.footerAddress ? `
        <div style="margin-bottom: 10px; font-size: 12px;">
          ${headerFooter.footerAddress}
        </div>
      ` : ''}
      
      ${headerFooter.footerShowUnsubscribe ? `
        <div style="margin-bottom: 10px; font-size: 12px;">
          <a href="${headerFooter.footerUnsubscribeUrl || '#'}" style="
            color: ${headerFooter.footerTextColor || '#FFFFFF'};
            text-decoration: underline;
          ">
            ${headerFooter.footerUnsubscribeText || 'Unsubscribe'}
          </a>
        </div>
      ` : ''}
      
      ${headerFooter.footerCopyrightText ? `
        <div style="font-size: 12px;">
          ${headerFooter.footerCopyrightText}
        </div>
      ` : ''}
    </div>`;
    
    console.log('[assembleEmailHtml] Generated footer HTML:', footerHtml);
  } else {
    console.log('[assembleEmailHtml] Footer not enabled or headerFooter is null');
  }

  // Build main content
  const mainContent = `<div class="email-content" style="padding: 40px 20px; background-color: ${background.contentBgColor};">${content}</div>`;

  // Assemble full HTML
  return `
    <!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
    <html xmlns="http://www.w3.org/1999/xhtml">
    <head>
      <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>Email Template</title>
      <style type="text/css">
        body { margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: ${background.bodyBgColor}; }
        .email-wrapper { width: 100%; margin: 0 auto; background-color: ${background.bodyBgColor}; }
        .email-container { max-width: ${background.maxWidth}; margin: 0 auto; background-color: ${background.containerBgColor}; }
        .email-content { padding: 40px 20px; background-color: ${background.contentBgColor}; }
        .email-footer { background-color: ${background.footerBgColor}; padding: 20px 10px; text-align: center; }
        .email-footer a { color: ${headerFooter?.footerTextColor || '#FFFFFF'}; text-decoration: underline; }
        .social-icon { display: inline-block; margin: 0 10px; width: 24px; height: 24px; background-color: #FFFFFF; border-radius: 50%; text-align: center; line-height: 24px; text-decoration: none; color: #333333; font-weight: bold; }
        @media only screen and (max-width: 600px) {
          .email-container { max-width: 100% !important; }
          .email-content { padding: 20px 10px !important; }
          .email-footer { padding: 15px 10px !important; }
        }
      </style>
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: ${background.bodyBgColor};">
      <div class="email-wrapper" style="width: 100%; margin: 0 auto; background-color: ${background.bodyBgColor};">
        <div class="email-container" style="max-width: ${background.maxWidth}; margin: 0 auto; background-color: ${background.containerBgColor};">
          ${headerHtml}
          ${mainContent}
          ${footerHtml}
        </div>
      </div>
    </body>
    </html>
  `;
}