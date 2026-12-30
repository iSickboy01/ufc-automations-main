// src/components/EmailTemplateBackgroundEditor.tsx
"use client"
import React, { useState, useEffect } from 'react';
import { BackgroundSettings, DEFAULT_BACKGROUND_SETTINGS } from '@/types/email-templates';
import { getTemplateBackground, saveTemplateBackground } from '@/services/emailBackgroundService';
import { getTemplateHeaderFooter } from '@/services/emailTemplateService';
import EmailHeaderFooterComponent from '../header-footer/EmailHeaderFooterComponent';

import { HexColorPicker } from 'react-colorful';
import * as Popover from '@radix-ui/react-popover';
import * as Tabs from '@radix-ui/react-tabs';
import * as Accordion from '@radix-ui/react-accordion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Save, RotateCcw, Palette, Layout, Settings } from 'lucide-react';
import { TooltipProvider } from '@radix-ui/react-tooltip';

interface EmailTemplateBackgroundEditorProps {
  currentHtml: string;
  onHtmlChange: (html: string) => void;
  templateId: string;
}

const EmailTemplateBackgroundEditor: React.FC<EmailTemplateBackgroundEditorProps> = ({
  currentHtml,
  onHtmlChange,
  templateId
}) => {
  const [activeTab, setActiveTab] = useState<string>('background');
  const [settings, setSettings] = useState<BackgroundSettings>(DEFAULT_BACKGROUND_SETTINGS);
  const [lastSavedSettings, setLastSavedSettings] = useState<BackgroundSettings>(DEFAULT_BACKGROUND_SETTINGS);
  const [previewHtml, setPreviewHtml] = useState<string>(currentHtml);
  const [loading, setLoading] = useState<boolean>(false);
  const [saveLoading, setSaveLoading] = useState<boolean>(false);
  const [headerFooterLoading, setHeaderFooterLoading] = useState<boolean>(false);
  const [headerFooterSettings, setHeaderFooterSettings] = useState<any>(null);
  const [previewLoading, setPreviewLoading] = useState<boolean>(false);
  const [toast, setToast] = useState<{ open: boolean, message: string, severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'success'
  });

  useEffect(() => {
    if (templateId) {
      setLoading(true);
      getTemplateBackground(templateId)
        .then(data => {
          if (data) {
            const sanitized = sanitizeSettings(data);
            setSettings(sanitized);
            setLastSavedSettings(sanitized);
          } else {
            parseExistingHtml(currentHtml);
          }
          setLoading(false);
        })
        .catch(() => {
          parseExistingHtml(currentHtml);
          setLoading(false);
        });
      setHeaderFooterLoading(true);
      getTemplateHeaderFooter(templateId)
        .then(data => {
          if (data) setHeaderFooterSettings(data);
          setHeaderFooterLoading(false);
        })
        .catch(() => setHeaderFooterLoading(false));
    } else {
      parseExistingHtml(currentHtml);
    }
  }, [templateId, currentHtml]);

  // Ensure settings are always in sync with fetched data
  useEffect(() => {
    if (templateId && lastSavedSettings && JSON.stringify(settings) !== JSON.stringify(lastSavedSettings)) {
      setSettings(lastSavedSettings);
    }
  }, [templateId, lastSavedSettings]);

  useEffect(() => {
    updatePreview();
  }, [settings, currentHtml, headerFooterSettings]);

  const parseExistingHtml = (html: string) => {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const extractedSettings: Partial<BackgroundSettings> = {};
      const bodyStyle = doc.body.getAttribute('style');
      if (bodyStyle) {
        const bodyBgMatch = bodyStyle.match(/background-color:\s*([^;]+)/i);
        if (bodyBgMatch) extractedSettings.bodyBgColor = bodyBgMatch[1].trim();
      }
      const mainContainers = doc.querySelectorAll('div[style*="margin: 0 auto"]');
      if (mainContainers.length > 0) {
        for (let i = 0; i < mainContainers.length; i++) {
          const container = mainContainers[i];
          const style = container.getAttribute('style') || '';
          if (style.includes('max-width')) {
            const bgMatch = style.match(/background-color:\s*([^;]+)/i);
            if (bgMatch) extractedSettings.containerBgColor = bgMatch[1].trim();
            const widthMatch = style.match(/max-width:\s*([^;]+)/i);
            if (widthMatch) extractedSettings.maxWidth = widthMatch[1].trim();
          }
        }
      }
      const possibleHeaders = doc.querySelectorAll('div[style*="background-color"]');
      if (possibleHeaders.length > 0) {
        const headerStyle = possibleHeaders[0].getAttribute('style') || '';
        const bgMatch = headerStyle.match(/background-color:\s*([^;]+)/i);
        if (bgMatch) extractedSettings.headerBgColor = bgMatch[1].trim();
      }
      if (possibleHeaders.length > 1) {
        const footerStyle = possibleHeaders[possibleHeaders.length - 1].getAttribute('style') || '';
        const bgMatch = footerStyle.match(/background-color:\s*([^;]+)/i);
        if (bgMatch) extractedSettings.footerBgColor = bgMatch[1].trim();
      }
      const contentDivs = doc.querySelectorAll('div[style*="padding"]');
      for (let i = 0; i < contentDivs.length; i++) {
        const style = contentDivs[i].getAttribute('style') || '';
        if (style.includes('padding') && style.includes('background-color')) {
          const bgMatch = style.match(/background-color:\s*([^;]+)/i);
          if (bgMatch) {
            extractedSettings.contentBgColor = bgMatch[1].trim();
            break;
          }
        }
      }
      const updatedSettings = {
        bodyBgColor: sanitizeColor(extractedSettings.bodyBgColor, DEFAULT_BACKGROUND_SETTINGS.bodyBgColor),
        containerBgColor: sanitizeColor(extractedSettings.containerBgColor, DEFAULT_BACKGROUND_SETTINGS.containerBgColor),
        headerBgColor: sanitizeColor(extractedSettings.headerBgColor, DEFAULT_BACKGROUND_SETTINGS.headerBgColor),
        contentBgColor: sanitizeColor(extractedSettings.contentBgColor, DEFAULT_BACKGROUND_SETTINGS.contentBgColor),
        footerBgColor: sanitizeColor(extractedSettings.footerBgColor, DEFAULT_BACKGROUND_SETTINGS.footerBgColor),
        maxWidth: extractedSettings.maxWidth || DEFAULT_BACKGROUND_SETTINGS.maxWidth
      };
      setSettings(updatedSettings);
      setLastSavedSettings(updatedSettings);
    } catch {
      setSettings(DEFAULT_BACKGROUND_SETTINGS);
      setLastSavedSettings(DEFAULT_BACKGROUND_SETTINGS);
    }
  };

  const updatePreview = async () => {
    try {
      setPreviewLoading(true);
      const parser = new DOMParser();
      const doc = parser.parseFromString(currentHtml, 'text/html');
      let contentHtml = '';
      const existingContentSection = doc.querySelector('div[style*="padding"][style*="background-color"]');
      if (existingContentSection) {
        contentHtml = existingContentSection.innerHTML;
      } else {
        contentHtml = doc.body.innerHTML;
      }
      const needsStructure = !doc.querySelector('body > div[style*="margin: 0 auto"]');
      if (needsStructure) {
        doc.body.innerHTML = '';
        const bodyStyles = `margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: ${settings.bodyBgColor};`;
        doc.body.setAttribute('style', bodyStyles);
        const outerContainer = doc.createElement('div');
        outerContainer.setAttribute('style', `width: 100%; margin: 0 auto; background-color: ${settings.bodyBgColor};`);
        const innerContainer = doc.createElement('div');
        innerContainer.setAttribute('style', `max-width: ${settings.maxWidth}; margin: 0 auto; background-color: ${settings.containerBgColor};`);
        if (headerFooterSettings && headerFooterSettings.headerEnabled) {
          const header = doc.createElement('div');
          header.setAttribute('style', `background-color: ${settings.headerBgColor}; padding: 24px 10px; text-align: center;`);
          header.innerHTML = generateHeaderHTML();
          innerContainer.appendChild(header);
        }
        const content = doc.createElement('div');
        content.setAttribute('style', `padding: 40px 20px; background-color: ${settings.contentBgColor};`);
        content.innerHTML = contentHtml;
        innerContainer.appendChild(content);
        if (headerFooterSettings && headerFooterSettings.footerEnabled) {
          const footer = doc.createElement('div');
          footer.setAttribute('style', `background-color: ${settings.footerBgColor}; padding: 20px 10px; text-align: center;`);
          footer.innerHTML = generateFooterHTML();
          innerContainer.appendChild(footer);
        }
        outerContainer.appendChild(innerContainer);
        doc.body.appendChild(outerContainer);
      } else {
        doc.body.style.backgroundColor = settings.bodyBgColor;
        const outerContainers = doc.querySelectorAll('body > div');
        if (outerContainers.length > 0) {
          (outerContainers[0] as HTMLElement).style.backgroundColor = settings.bodyBgColor;
          const innerContainers = outerContainers[0].querySelectorAll('div');
          if (innerContainers.length > 0) {
            for (let i = 0; i < innerContainers.length; i++) {
              const style = innerContainers[i].getAttribute('style') || '';
              if (style.includes('max-width')) {
                innerContainers[i].style.backgroundColor = settings.containerBgColor;
                innerContainers[i].style.maxWidth = settings.maxWidth;
                const sections = innerContainers[i].children;
                for (let j = 0; j < sections.length; j++) {
                  const sectionEl = sections[j] as HTMLElement;
                  const sectionStyle = sectionEl.getAttribute('style') || '';
                  if (j === 0 && (sectionStyle.includes('text-align: center') || headerFooterSettings?.headerEnabled)) {
                    sectionEl.style.backgroundColor = settings.headerBgColor;
                    if (headerFooterSettings?.headerEnabled) {
                      sectionEl.innerHTML = generateHeaderHTML();
                    }
                  } else if (j === sections.length - 1 && (sectionStyle.includes('text-align: center') || headerFooterSettings?.footerEnabled)) {
                    sectionEl.style.backgroundColor = settings.footerBgColor;
                    if (headerFooterSettings?.footerEnabled) {
                      sectionEl.innerHTML = generateFooterHTML();
                    }
                  } else if (sectionStyle.includes('padding')) {
                    sectionEl.style.backgroundColor = settings.contentBgColor;
                    if (contentHtml && !sectionEl.innerHTML.trim()) {
                      sectionEl.innerHTML = contentHtml;
                    }
                  }
                }
                break;
              }
            }
          }
        }
      }
      const updatedHtml = doc.documentElement.outerHTML;
      setPreviewHtml(updatedHtml);
      setPreviewLoading(false);
    } catch {
      setPreviewHtml(currentHtml);
      setPreviewLoading(false);
    }
  };

  const generateHeaderHTML = () => {
    if (!headerFooterSettings || !headerFooterSettings.headerEnabled) return '';
    let headerHTML = '';
    if (headerFooterSettings.headerLogo) {
      const logoAlignment = headerFooterSettings.headerLogoAlignment || 'center';
      const logoWidth = headerFooterSettings.headerLogoWidth || 200;
      headerHTML += `<div style="text-align: ${logoAlignment}; margin-bottom: ${headerFooterSettings.headerContent ? '10px' : '0'};"><img src="${headerFooterSettings.headerLogo}" alt="Logo" style="max-width: ${logoWidth}px; max-height: 80px;" /></div>`;
    }
    if (headerFooterSettings.headerContent) {
      headerHTML += `<div style="color: ${headerFooterSettings.headerTextColor || '#FFFFFF'}; font-size: 22px; font-weight: bold; text-align: ${headerFooterSettings.headerLogo ? headerFooterSettings.headerLogoAlignment || 'center' : 'center'};">${headerFooterSettings.headerContent}</div>`;
    }
    return headerHTML;
  };

  const generateFooterHTML = () => {
    if (!headerFooterSettings || !headerFooterSettings.footerEnabled) return '';
    let footerHTML = '';
    if (headerFooterSettings.footerContent) {
      footerHTML += `<div style="margin-bottom: 15px; color: ${headerFooterSettings.footerTextColor || '#FFFFFF'};">${headerFooterSettings.footerContent}</div>`;
    }
    if (headerFooterSettings.footerShowSocialIcons && headerFooterSettings.footerSocialLinks?.length > 0) {
      footerHTML += '<div style="margin-bottom: 15px;">';
      headerFooterSettings.footerSocialLinks.filter((link: any) => link.enabled).forEach((link: any) => {
        footerHTML += `<span style="display: inline-block; margin: 0 10px; width: 24px; height: 24px; background-color: #FFFFFF; border-radius: 50%; text-align: center; line-height: 24px; color: #333333; font-weight: bold;">${link.platform.charAt(0).toUpperCase()}</span>`;
      });
      footerHTML += '</div>';
    }
    if (headerFooterSettings.footerShowAddress && headerFooterSettings.footerAddress) {
      footerHTML += `<div style="margin-bottom: 10px; font-size: 12px; color: ${headerFooterSettings.footerTextColor || '#FFFFFF'};">${headerFooterSettings.footerAddress}</div>`;
    }
    if (headerFooterSettings.footerShowUnsubscribe) {
      footerHTML += `<div style="margin-bottom: 10px; font-size: 12px;"><a href="${headerFooterSettings.footerUnsubscribeUrl || '#'}" style="color: ${headerFooterSettings.footerTextColor || '#FFFFFF'}; text-decoration: underline;">${headerFooterSettings.footerUnsubscribeText || 'Unsubscribe'}</a></div>`;
    }
    if (headerFooterSettings.footerCopyrightText) {
      footerHTML += `<div style="font-size: 12px; color: ${headerFooterSettings.footerTextColor || '#FFFFFF'};">${headerFooterSettings.footerCopyrightText}</div>`;
    }
    return footerHTML;
  };

  const applyChanges = () => {
    onHtmlChange(previewHtml);
    if (templateId) {
      setSaveLoading(true);
      saveTemplateBackground(templateId, settings)
        .then(savedSettings => {
          setLastSavedSettings(savedSettings);
          setSaveLoading(false);
          showToast('success', 'Background settings saved to database');
        })
        .catch(() => {
          setSaveLoading(false);
          showToast('error', 'Failed to save background settings to database');
        });
    } else {
      setLastSavedSettings({ ...settings });
      showToast('info', 'Changes applied to editor (not saved to database)');
    }
  };

  const resetChanges = () => {
    setSettings({ ...lastSavedSettings });
  };

  const handleHeaderFooterChange = (newSettings: any) => {
    setHeaderFooterSettings(newSettings);
    updatePreview();
  };

  const showToast = (severity: 'success' | 'error' | 'info', message: string) => {
    setToast({ open: true, message, severity });
  };
  const handleToastClose = () => {
    setToast(prev => ({ ...prev, open: false }));
  };

  // ColorPicker using Radix Popover + react-colorful
  const ColorPicker = ({ value, onChange, label }: { value: string, onChange: (color: string) => void, label: string }) => {
    const [open, setOpen] = useState(false);
    const [localValue, setLocalValue] = useState(value || '#FFFFFF');

    // Update local value when prop changes
    useEffect(() => {
      setLocalValue(value || '#FFFFFF');
    }, [value]);

    const handleColorChange = (color: string) => {
      setLocalValue(color);
      onChange(color);
    };

    const handleHexInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = e.target.value;
      setLocalValue(newValue);
      // Only call onChange if it's a valid hex color
      if (/^#([0-9A-Fa-f]{3}){1,2}$/i.test(newValue)) {
        onChange(newValue);
      }
    };

    const handleHexInputBlur = () => {
      // Ensure we have a valid hex color on blur
      if (!/^#([0-9A-Fa-f]{3}){1,2}$/i.test(localValue)) {
        setLocalValue(value || '#FFFFFF');
      }
    };

    return (
      <div className="flex items-center gap-2">
        <Popover.Root open={open} onOpenChange={setOpen}>
          <Popover.Trigger asChild>
            <button
              type="button"
              aria-label={`Pick color for ${label}`}
              className="w-9 h-9 rounded-md border-2 border-slate-200 shadow-sm hover:border-slate-300 transition-colors"
              style={{ background: value || '#FFFFFF' }}
            />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              sideOffset={8}
              className="z-50 bg-white rounded-lg shadow-lg p-4 min-w-[220px]"
              onInteractOutside={(e) => {
                // Prevent closing when clicking inside the color picker
                if (e.target instanceof Element) {
                  const target = e.target as Element;
                  if (target.closest('.color-picker-content')) {
                    e.preventDefault();
                  }
                }
              }}
            >
              <div className="color-picker-content">
                <HexColorPicker
                  color={localValue}
                  onChange={handleColorChange}
                  style={{ width: '180px', height: '120px', marginBottom: 12 }}
                />
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs text-gray-500">HEX:</span>
                  <input
                    type="text"
                    value={localValue}
                    onChange={handleHexInputChange}
                    onBlur={handleHexInputBlur}
                    className="w-24 px-2 py-1 border border-slate-200 rounded text-sm font-mono bg-gray-50 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    maxLength={7}
                    pattern="#([0-9A-Fa-f]{6})"
                    aria-label="Hex color value"
                    onKeyDown={(e) => {
                      // Prevent popover from closing on Enter
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        e.currentTarget.blur();
                      }
                    }}
                  />
                </div>
              </div>
              <Popover.Arrow className="fill-white" />
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
        <span className="text-sm text-gray-600">{label}</span>
      </div>
    );
  };

  if (loading && headerFooterLoading) {
    return (
      <TooltipProvider>
        <div className="w-full h-full">
          <Card className="mb-6 p-6">
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="animate-spin h-8 w-8 text-indigo-500 mx-auto mb-4">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                  </svg>
                </div>
                <p className="text-gray-600 font-medium">Loading background settings...</p>
                <p className="text-gray-400 text-sm mt-1">Please wait while we load your template configuration</p>
              </div>
            </div>
          </Card>
        </div>
      </TooltipProvider>
    );
  }

  return (
    <TooltipProvider>
      <div className="w-full h-full">
        <Card className="mb-6 p-6">
          <Tabs.Root value={activeTab} onValueChange={setActiveTab} className="w-full">
            <Tabs.List className="flex gap-2 border-b mb-6">
              <Tabs.Trigger value="background" className="flex items-center gap-2 px-4 py-2 text-sm font-medium data-[state=active]:border-b-2 data-[state=active]:border-blue-600">
                <Palette className="w-4 h-4" /> Background & Layout
              </Tabs.Trigger>
              <Tabs.Trigger value="headerfooter" className="flex items-center gap-2 px-4 py-2 text-sm font-medium data-[state=active]:border-b-2 data-[state=active]:border-blue-600">
                <Layout className="w-4 h-4" /> Header & Footer
              </Tabs.Trigger>
            </Tabs.List>
            <Tabs.Content value="background" className="w-full">
              <div className="flex flex-col gap-6">
                <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-4">
                  <h2 className="text-xl font-bold">Email Background & Structure</h2>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={resetChanges} disabled={JSON.stringify(settings) === JSON.stringify(lastSavedSettings)}>
                      <RotateCcw className="w-4 h-4 mr-1" /> Reset
                    </Button>
                    <Button variant="default" onClick={applyChanges} disabled={JSON.stringify(settings) === JSON.stringify(lastSavedSettings) || saveLoading}>
                      {saveLoading ? <span className="animate-spin mr-2"><Save className="w-4 h-4" /></span> : <Save className="w-4 h-4 mr-1" />} {templateId ? 'Save & Apply' : 'Apply Changes'}
                    </Button>
                  </div>
                </div>
                <p className="text-gray-500 text-sm mb-2">
                  Customize the background colors and structure of your email template.
                  {templateId && <span className="text-green-600 ml-2">Your changes will be saved to the database.</span>}
                </p>
                <Accordion.Root type="multiple" className="w-full">
                  <Accordion.Item value="general" className="mb-4 border rounded-lg">
                    <Accordion.Header>
                      <Accordion.Trigger className="flex items-center gap-2 px-4 py-2 w-full text-left font-semibold">
                        <Settings className="w-4 h-4" /> General Settings
                      </Accordion.Trigger>
                    </Accordion.Header>
                    <Accordion.Content className="px-4 pb-4 pt-2">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <span className="block text-xs text-gray-500 mb-1">Email Body Background</span>
                          <ColorPicker value={settings.bodyBgColor} onChange={color => setSettings({ ...settings, bodyBgColor: color })} label="Outside container" />
                        </div>
                        <div>
                          <span className="block text-xs text-gray-500 mb-1">Container Background</span>
                          <ColorPicker value={settings.containerBgColor} onChange={color => setSettings({ ...settings, containerBgColor: color })} label="Main container" />
                        </div>
                        <div>
                          <span className="block text-xs text-gray-500 mb-1">Container Width</span>
                          <input
                            type="text"
                            value={settings.maxWidth || ''}
                            onChange={e => setSettings({ ...settings, maxWidth: e.target.value })}
                            placeholder="e.g. 650px"
                            className="w-36 px-2 py-1 border border-slate-200 rounded text-sm bg-gray-50 text-gray-900"
                          />
                        </div>
                      </div>
                    </Accordion.Content>
                  </Accordion.Item>
                  <Accordion.Item value="sectioncolors" className="mb-4 border rounded-lg">
                    <Accordion.Header>
                      <Accordion.Trigger className="flex items-center gap-2 px-4 py-2 w-full text-left font-semibold">
                        <Settings className="w-4 h-4" /> Section Colors
                      </Accordion.Trigger>
                    </Accordion.Header>
                    <Accordion.Content className="px-4 pb-4 pt-2">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <span className="block text-xs text-gray-500 mb-1">Header Background</span>
                          <ColorPicker value={settings.headerBgColor} onChange={color => setSettings({ ...settings, headerBgColor: color })} label="Header" />
                        </div>
                        <div>
                          <span className="block text-xs text-gray-500 mb-1">Content Background</span>
                          <ColorPicker value={settings.contentBgColor} onChange={color => setSettings({ ...settings, contentBgColor: color })} label="Content" />
                        </div>
                        <div>
                          <span className="block text-xs text-gray-500 mb-1">Footer Background</span>
                          <ColorPicker value={settings.footerBgColor} onChange={color => setSettings({ ...settings, footerBgColor: color })} label="Footer" />
                        </div>
                      </div>
                    </Accordion.Content>
                  </Accordion.Item>
                </Accordion.Root>
              </div>
            </Tabs.Content>
            <Tabs.Content value="headerfooter" className="w-full">
              <EmailHeaderFooterComponent
                templateId={templateId}
                onHeaderFooterChange={handleHeaderFooterChange}
                headerBgColor={settings.headerBgColor}
                footerBgColor={settings.footerBgColor}
              />
            </Tabs.Content>
          </Tabs.Root>
        </Card>
        <Card className="p-6 mb-6 bg-gray-50">
          <h3 className="text-lg font-semibold mb-2">Preview Email with Background</h3>
          <div className="border border-gray-200 bg-white p-2 h-[300px] overflow-hidden rounded-lg">
            {previewLoading ? (
              <div className="flex items-center justify-center h-full">
                <span className="animate-spin mr-2"><Save className="w-4 h-4" /></span>
                <span className="text-gray-500">Updating preview...</span>
              </div>
            ) : (
              <div className="h-full overflow-auto">
                <div
                  dangerouslySetInnerHTML={{ __html: previewHtml }}
                  style={{
                    transform: 'scale(0.7)',
                    transformOrigin: 'top left',
                  }}
                />
              </div>
            )}
          </div>
          <span className="text-xs text-gray-400 mt-1 block">
            This is a scaled preview. {templateId ? 'Click "Save & Apply" to update the editor and save to database.' : 'Click "Apply Changes" to update the main editor.'}
          </span>
        </Card>
        {/* Toast Notification */}
        <Dialog open={toast.open} onOpenChange={handleToastClose}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Notification</DialogTitle>
            </DialogHeader>
            <Alert variant={toast.severity === 'error' ? 'destructive' : 'default'}>
              <AlertTitle>{toast.severity === 'success' ? 'Success' : toast.severity === 'error' ? 'Error' : 'Info'}</AlertTitle>
              <AlertDescription>{toast.message}</AlertDescription>
            </Alert>
            <DialogFooter>
              <Button onClick={handleToastClose}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
};

function sanitizeColor(color: any, fallback = '#FFFFFF') {
  return (typeof color === 'string' && /^#([0-9A-F]{3}){1,2}$/i.test(color.trim()))
    ? color.trim()
    : fallback;
}

function sanitizeSettings(settings: Partial<BackgroundSettings>): BackgroundSettings {
  return {
    bodyBgColor: sanitizeColor(settings.bodyBgColor, DEFAULT_BACKGROUND_SETTINGS.bodyBgColor),
    containerBgColor: sanitizeColor(settings.containerBgColor, DEFAULT_BACKGROUND_SETTINGS.containerBgColor),
    headerBgColor: sanitizeColor(settings.headerBgColor, DEFAULT_BACKGROUND_SETTINGS.headerBgColor),
    contentBgColor: sanitizeColor(settings.contentBgColor, DEFAULT_BACKGROUND_SETTINGS.contentBgColor),
    footerBgColor: sanitizeColor(settings.footerBgColor, DEFAULT_BACKGROUND_SETTINGS.footerBgColor),
    maxWidth: typeof settings.maxWidth === 'string' && settings.maxWidth.trim() ? settings.maxWidth : DEFAULT_BACKGROUND_SETTINGS.maxWidth,
  };
}

export default EmailTemplateBackgroundEditor;
