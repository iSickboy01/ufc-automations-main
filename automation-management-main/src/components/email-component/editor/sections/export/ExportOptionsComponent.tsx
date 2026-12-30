// src/components/editor/sections/ExportOptionsComponent.tsx
import React, { useState, useRef } from 'react';
import { Download, ChevronDown } from 'lucide-react';
import { getTemplateHeaderFooter, applyHeaderFooterToContent } from '@/services/emailTemplateService';
import { DEFAULT_BACKGROUND_SETTINGS } from '@/types/email-templates';
import { getTemplateBackground } from '@/services/emailBackgroundService';

// Radix UI and shadcn/ui imports
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

interface ExportOptionsComponentProps {
  html: string;
  rawTemplateHtml: string;
  previewData: Record<string, any>;
  templateId: string;
  templateName?: string;
}

const ExportOptionsComponent: React.FC<ExportOptionsComponentProps> = ({
  html, // HTML with variables replaced with preview data
  rawTemplateHtml, // Original HTML with variable placeholders
  previewData,
  templateId,
  templateName = 'email-template'
}) => {
  const [exporting, setExporting] = useState<boolean>(false);
  const contentRef = useRef<string>(html);

  // Update contentRef when html changes
  React.useEffect(() => {
    contentRef.current = html;
  }, [html]);

  // Show success/error messages
  const showMessage = (type: 'success' | 'error', message: string) => {
    // For now, use alert. You can replace this with a proper toast notification system
    if (type === 'success') {
      alert(`Success: ${message}`);
    } else {
      alert(`Error: ${message}`);
    }
  };

  // Export complete template with variables preserved (not replaced with data)
  const exportTemplateWithVariables = async () => {
    try {
      setExporting(true);

      // IMPORTANT: We need to start with the raw template HTML that contains variables
      // NOT the html that has already had variables replaced
      const templateContent = rawTemplateHtml;

      // Get the background settings
      let backgroundSettings = DEFAULT_BACKGROUND_SETTINGS;
      try {
        const dbSettings = await getTemplateBackground(templateId);
        if (dbSettings) {
          backgroundSettings = dbSettings;
        }
      } catch (error) {
        console.error('Error loading background settings:', error);
      }

      // Create a very simple, clean template with our content
      const cleanTemplate = `
  <!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
  <html xmlns="http://www.w3.org/1999/xhtml">
  <head>
	<meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1.0" />
	<title>${templateName || 'Email Template'}</title>
	<style type="text/css">
	  body { margin: 0; padding: 0; min-width: 100%; font-family: Arial, sans-serif; }
	  .email-container { width: 100%; margin: 0 auto; max-width: ${backgroundSettings.maxWidth}; }
	  .email-header { background-color: ${backgroundSettings.headerBgColor}; padding: 20px; text-align: center; }
	  .email-body { background-color: ${backgroundSettings.contentBgColor}; padding: 40px 20px; }
	  .email-footer { background-color: ${backgroundSettings.footerBgColor}; padding: 20px; text-align: center; }
	  .variable { color: #2563eb; font-weight: bold; background-color: rgba(59, 130, 246, 0.1); border-radius: 0.25rem; padding: 2px 4px; }
	</style>
  </head>
  <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: ${backgroundSettings.bodyBgColor};">
	<div style="width: 100%; margin: 0 auto; background-color: ${backgroundSettings.bodyBgColor};">
	  <div class="email-container" style="margin: 0 auto; background-color: ${backgroundSettings.containerBgColor};">
		<!-- Header will be added here -->
		<div class="email-header-placeholder"></div>
		
		<!-- Main Content -->
		<div class="email-body" style="padding: 40px 20px; background-color: ${backgroundSettings.contentBgColor};">
		  ${templateContent}
		</div>
		
		<!-- Footer will be added here -->
		<div class="email-footer-placeholder"></div>
	  </div>
	</div>
  </body>
  </html>
	  `;

      // Create a DOM parser to work with the HTML
      const parser = new DOMParser();
      const doc = parser.parseFromString(cleanTemplate, 'text/html');

      // Now, let's add header and footer without using the applyHeaderFooterToContent function
      // This way we can ensure variables don't get replaced
      try {
        const headerPlaceholder = doc.querySelector('.email-header-placeholder');
        const footerPlaceholder = doc.querySelector('.email-footer-placeholder');

        // Get header/footer settings
        const headerFooterSettings = await getTemplateHeaderFooter(templateId);

        if (headerFooterSettings) {
          // Create header
          if (headerFooterSettings.headerEnabled) {
            const headerDiv = doc.createElement('div');
            headerDiv.className = 'email-header';
            headerDiv.style.backgroundColor = backgroundSettings.headerBgColor;
            headerDiv.style.padding = '20px';
            headerDiv.style.textAlign = 'center';

            let headerContent = '';

            // Add logo if available
            if (headerFooterSettings.headerLogo) {
              const logoAlignment = headerFooterSettings.headerLogoAlignment || 'center';
              headerContent += `
				<div style="text-align: ${logoAlignment}; margin-bottom: ${headerFooterSettings.headerContent ? '10px' : '0'};">
				  <img src="${headerFooterSettings.headerLogo}" alt="Logo" style="max-width: ${headerFooterSettings.headerLogoWidth || 200}px; max-height: 80px;" />
				</div>
			  `;
            }

            // Add header text if available
            if (headerFooterSettings.headerContent) {
              headerContent += `
				<div style="color: ${headerFooterSettings.headerTextColor || '#FFFFFF'}; font-size: 22px; font-weight: bold;">
				  ${headerFooterSettings.headerContent}
				</div>
			  `;
            }

            headerDiv.innerHTML = headerContent;

            // Replace placeholder with actual header
            headerPlaceholder?.parentNode?.replaceChild(headerDiv, headerPlaceholder);
          } else {
            // If header is disabled, remove the placeholder
            headerPlaceholder?.remove();
          }

          // Create footer
          if (headerFooterSettings.footerEnabled) {
            const footerDiv = doc.createElement('div');
            footerDiv.className = 'email-footer';
            footerDiv.style.backgroundColor = backgroundSettings.footerBgColor;
            footerDiv.style.padding = '20px';
            footerDiv.style.textAlign = 'center';
            footerDiv.style.color = headerFooterSettings.footerTextColor || '#FFFFFF';

            let footerContent = '';

            // Add footer content if available
            if (headerFooterSettings.footerContent) {
              footerContent += `
				<div style="margin-bottom: 15px;">
				  ${headerFooterSettings.footerContent}
				</div>
			  `;
            }

            // Add social icons if enabled
            if (headerFooterSettings.footerShowSocialIcons && headerFooterSettings.footerSocialLinks?.length > 0) {
              footerContent += '<div style="margin-bottom: 15px;">';

              headerFooterSettings.footerSocialLinks
                .filter((link: { enabled: boolean; url: string; platform: string }) => link.enabled)
                .forEach((link: { enabled: boolean; url: string; platform: string }) => {
                  footerContent += `
					<a href="${link.url}" target="_blank" rel="noopener noreferrer" style="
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
				  `;
                });

              footerContent += '</div>';
            }

            // Add company address if enabled
            if (headerFooterSettings.footerShowAddress && headerFooterSettings.footerAddress) {
              footerContent += `
				<div style="margin-bottom: 10px; font-size: 12px;">
				  ${headerFooterSettings.footerAddress}
				</div>
			  `;
            }

            // Add unsubscribe link if enabled
            if (headerFooterSettings.footerShowUnsubscribe) {
              footerContent += `
				<div style="margin-bottom: 10px; font-size: 12px;">
				  <a href="${headerFooterSettings.footerUnsubscribeUrl || '#'}" style="
					color: ${headerFooterSettings.footerTextColor || '#FFFFFF'};
					text-decoration: underline;
				  ">
					${headerFooterSettings.footerUnsubscribeText || 'Unsubscribe'}
				  </a>
				</div>
			  `;
            }

            // Add copyright text
            if (headerFooterSettings.footerCopyrightText) {
              footerContent += `
				<div style="font-size: 12px;">
				  ${headerFooterSettings.footerCopyrightText}
				</div>
			  `;
            }

            footerDiv.innerHTML = footerContent;

            // Replace placeholder with actual footer
            footerPlaceholder?.parentNode?.replaceChild(footerDiv, footerPlaceholder);
          } else {
            // If footer is disabled, remove the placeholder
            footerPlaceholder?.remove();
          }
        } else {
          // If no header/footer settings, remove the placeholders
          headerPlaceholder?.remove();
          footerPlaceholder?.remove();
        }
      } catch (error) {
        console.error('Error adding header/footer:', error);
        // Remove placeholders if we couldn't add header/footer
        doc.querySelector('.email-header-placeholder')?.remove();
        doc.querySelector('.email-footer-placeholder')?.remove();
      }

      // Final check to make sure variables are preserved
      // Look for elements with variables and add a class to style them
      const allElements = doc.querySelectorAll('*');
      allElements.forEach(el => {
        if (el.innerHTML && el.innerHTML.includes('{{.')) {
          // This is a text node containing a variable
          const updatedContent = el.innerHTML.replace(
            /{{\.([^}]+)}}/g,
            '<span class="variable" style="background-color: rgba(59, 130, 246, 0.1); border-radius: 0.25rem; padding: 0.125rem 0.25rem; color: rgb(29, 78, 216); white-space: nowrap;">{{.$1}}</span>'
          );
          el.innerHTML = updatedContent;
        }
      });

      // Get the complete HTML
      const completeHtml = '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;

      // Create and download the file
      const blob = new Blob([completeHtml], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${templateName.toLowerCase().replace(/\s+/g, '-')}-template-with-variables.html`;
      a.click();
      URL.revokeObjectURL(url);

      showMessage('success', 'Template with variables exported successfully');
    } catch (error) {
      console.error('Error exporting template with variables:', error);
      showMessage('error', 'Failed to export template with variables');
    } finally {
      setExporting(false);
    }
  };

  // Helper function to wrap HTML for email
  const wrapHtmlForEmail = (content: string): string => {
    return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Email Template</title>
  <style type="text/css">
    body { margin: 0; padding: 0; min-width: 100%; font-family: Arial, sans-serif; }
    .variable { 
      color: #2563eb; 
      font-weight: inherit; 
      font-family: inherit; 
      font-size: inherit; 
    }
  </style>
</head>
<body>
  ${content}
</body>
</html>`;
  };

  // Helper function to extract content from HTML
  const extractContentFromHtml = (htmlString: string): string => {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlString, 'text/html');

      // Try to find the main content area
      const contentSelectors = [
        '.email-content',
        '.email-body',
        '.content',
        'body > div',
        'body'
      ];

      for (const selector of contentSelectors) {
        const element = doc.querySelector(selector);
        if (element && element.innerHTML.trim()) {
          return element.innerHTML;
        }
      }

      // Fallback: return the body content
      return doc.body.innerHTML;
    } catch (error) {
      console.error('Error extracting content:', error);
      return htmlString; // Return original if extraction fails
    }
  };

  // Export complete template with backgrounds and header/footer
  const exportCompleteTemplate = async () => {
    try {
      setExporting(true);

      // Get background settings
      let backgroundSettings = DEFAULT_BACKGROUND_SETTINGS;
      try {
        const dbSettings = await getTemplateBackground(templateId);
        if (dbSettings) {
          backgroundSettings = dbSettings;
        }
      } catch (error) {
        console.error('Error loading background settings:', error);
      }

      // Apply header and footer to the content
      const finalHtml = await applyHeaderFooterToContent(templateId, html, previewData);

      // Wrap in complete email structure with backgrounds
      const completeHtml = `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Email Template</title>
  <style type="text/css">
    body { 
      margin: 0; 
      padding: 0; 
      font-family: Arial, sans-serif; 
      background-color: ${backgroundSettings.bodyBgColor}; 
    }
    .email-wrapper { 
      width: 100%; 
      margin: 0 auto; 
      background-color: ${backgroundSettings.bodyBgColor}; 
    }
    .email-container { 
      max-width: ${backgroundSettings.maxWidth}; 
      margin: 0 auto; 
      background-color: ${backgroundSettings.containerBgColor}; 
    }
    .email-content {
      padding: 40px 20px; 
      background-color: ${backgroundSettings.contentBgColor}; 
    }
  </style>
</head>
<body>
  <div class="email-wrapper">
    <div class="email-container">
      ${finalHtml}
    </div>
  </div>
</body>
</html>`;

      const blob = new Blob([completeHtml], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${templateName.toLowerCase().replace(/\s+/g, '-')}-complete.html`;
      a.click();
      URL.revokeObjectURL(url);

      showMessage('success', 'Complete template exported successfully');
    } catch (error) {
      console.error('Error exporting complete template:', error);
      showMessage('error', 'Failed to export complete template');
    } finally {
      setExporting(false);
    }
  };

  // Export with preview data (variables replaced)
  const exportWithPreviewData = async () => {
    try {
      setExporting(true);

      // Get background settings
      let backgroundSettings = DEFAULT_BACKGROUND_SETTINGS;
      try {
        const dbSettings = await getTemplateBackground(templateId);
        if (dbSettings) {
          backgroundSettings = dbSettings;
        }
      } catch (error) {
        console.error('Error loading background settings:', error);
      }

      // Apply header and footer to the content with preview data
      const finalHtml = await applyHeaderFooterToContent(templateId, html, previewData);

      // Wrap in email structure
      const emailHtml = `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${templateName} - With Preview Data</title>
  <style type="text/css">
    body { 
      margin: 0; 
      padding: 0; 
      font-family: Arial, sans-serif; 
      background-color: ${backgroundSettings.bodyBgColor}; 
    }
    .email-wrapper { 
      width: 100%; 
      margin: 0 auto; 
      background-color: ${backgroundSettings.bodyBgColor}; 
    }
    .email-container { 
      max-width: ${backgroundSettings.maxWidth}; 
      margin: 0 auto; 
      background-color: ${backgroundSettings.containerBgColor}; 
    }
    .email-content {
      padding: 40px 20px; 
      background-color: ${backgroundSettings.contentBgColor}; 
    }
  </style>
</head>
<body>
  <div class="email-wrapper">
    <div class="email-container">
      ${finalHtml}
    </div>
  </div>
</body>
</html>`;

      const blob = new Blob([emailHtml], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${templateName.toLowerCase().replace(/\s+/g, '-')}-with-data.html`;
      a.click();
      URL.revokeObjectURL(url);

      showMessage('success', 'Template with preview data exported successfully');
    } catch (error) {
      console.error('Error exporting template with preview data:', error);
      showMessage('error', 'Failed to export template with preview data');
    } finally {
      setExporting(false);
    }
  };

  // Export without backgrounds
  const exportWithoutBackgrounds = async () => {
    try {
      setExporting(true);

      // Apply header and footer
      const finalHtml = await applyHeaderFooterToContent(templateId, html, previewData);

      // Remove background colors and images
      const parser = new DOMParser();
      const doc = parser.parseFromString(finalHtml, 'text/html');

      const removeBackgrounds = (element: Element) => {
        if (element instanceof HTMLElement) {
          element.style.backgroundColor = '';
          element.style.backgroundImage = '';
          element.style.background = '';
        }

        // Recursively process children
        Array.from(element.children).forEach(removeBackgrounds);
      };

      removeBackgrounds(doc.body);

      // Wrap in clean HTML
      const cleanHtml = `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${templateName} - No Backgrounds</title>
  <style type="text/css">
    body { margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #FFFFFF; }
    .email-container { max-width: 650px; margin: 0; background-color: #FFFFFF; }
    .email-content { padding: 40px 20px; background-color: #FFFFFF; }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="email-content">
      ${doc.body.innerHTML}
    </div>
  </div>
</body>
</html>`;

      const blob = new Blob([cleanHtml], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${templateName.toLowerCase().replace(/\s+/g, '-')}-no-backgrounds.html`;
      a.click();
      URL.revokeObjectURL(url);

      showMessage('success', 'Template without backgrounds exported successfully');
    } catch (error) {
      console.error('Error exporting template without backgrounds:', error);
      showMessage('error', 'Failed to export template without backgrounds');
    } finally {
      setExporting(false);
    }
  };

  // Export content only (minimal HTML)
  const exportContentOnly = async () => {
    try {
      setExporting(true);

      // Store the content for safekeeping
      const originalContent = contentRef.current || html;

      // Extract just the content
      const extractedContent = extractContentFromHtml(originalContent);

      // Wrap in minimal HTML
      const minimalHtml = `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${templateName} - Content Only</title>
  <style type="text/css">
    body { margin: 0; padding: 20px; font-family: Arial, sans-serif; }
    .variable { color: #2563eb; font-weight: bold; }
  </style>
</head>
<body>
  ${extractedContent}
</body>
</html>`;

      const blob = new Blob([minimalHtml], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${templateName.toLowerCase().replace(/\s+/g, '-')}-content-only.html`;
      a.click();
      URL.revokeObjectURL(url);

      showMessage('success', 'Content-only template exported successfully');
    } catch (error) {
      console.error('Error exporting content-only template:', error);
      showMessage('error', 'Failed to export content-only template');
    } finally {
      setExporting(false);
    }
  };

  // Export header and footer only
  const exportHeaderFooterOnly = async () => {
    try {
      setExporting(true);

      // Get header/footer settings
      let headerFooterSettings = null;
      try {
        headerFooterSettings = await getTemplateHeaderFooter(templateId);
      } catch (error) {
        console.error('Error loading header/footer settings:', error);
        showMessage('error', 'No header/footer settings found for this template');
        setExporting(false);
        return;
      }

      if (!headerFooterSettings) {
        showMessage('error', 'No header/footer settings found for this template');
        setExporting(false);
        return;
      }

      // Create a clean HTML structure with just header and footer
      const cleanHtml = `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${templateName} - Header and Footer</title>
  <style type="text/css">
    body { margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #FFFFFF; }
    .container { max-width: 650px; margin: 0 auto; background-color: #FFFFFF; }
    .content-placeholder { padding: 40px 20px; background-color: #F9F9F9; text-align: center; border: 1px dashed #CCCCCC; }
  </style>
</head>
<body>
  <div class="container">
    <!-- Content will be replaced with header and footer -->
    <div class="content-placeholder">
      <p>Your email content will appear here.</p>
      <p>Replace this section with your actual email content.</p>
    </div>
  </div>
</body>
</html>`;

      // Apply header and footer
      const headerFooterHtml = await applyHeaderFooterToContent(templateId, cleanHtml, previewData);

      const blob = new Blob([headerFooterHtml], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${templateName.toLowerCase().replace(/\s+/g, '-')}-header-footer.html`;
      a.click();
      URL.revokeObjectURL(url);

      showMessage('success', 'Header and footer template exported successfully');
    } catch (error) {
      console.error('Error exporting header/footer template:', error);
      showMessage('error', 'Failed to export header/footer template');
    } finally {
      setExporting(false);
    }
  };

  // Export JSON schema for the template (variables and their defaults)
  const exportVariableSchema = () => {
    try {
      setExporting(true);

      // Create JSON schema with variable keys and their default values
      const schema = Object.fromEntries(
        Object.keys(previewData).map(key => [key, previewData[key] || ''])
      );

      const blob = new Blob([JSON.stringify(schema, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${templateName.toLowerCase().replace(/\s+/g, '-')}-variables.json`;
      a.click();
      URL.revokeObjectURL(url);

      showMessage('success', 'Template variables exported successfully');
    } catch (error) {
      console.error('Error exporting variable schema:', error);
      showMessage('error', 'Failed to export variable schema');
    } finally {
      setExporting(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={exporting} className="flex items-center gap-2">
          <Download className="w-4 h-4" />
          Export
          <ChevronDown className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuItem onClick={exportCompleteTemplate}>
          Export Complete Template
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportWithPreviewData}>
          Export With Preview Data
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportWithoutBackgrounds}>
          Export Without Backgrounds
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportContentOnly}>
          Export Content Only
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportHeaderFooterOnly}>
          Export Header/Footer Only
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportVariableSchema}>
          Export Variables Schema
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportTemplateWithVariables}>
          Export Template With Variables
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ExportOptionsComponent;
