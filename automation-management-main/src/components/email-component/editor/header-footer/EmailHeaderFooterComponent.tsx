// src/components/editor/EmailHeaderFooterComponent.tsx
"use client"
import React, { useState, useEffect } from 'react';
import {
  getTemplateHeaderFooter,
  updateTemplateHeaderFooter
} from '@/services/emailTemplateService';
import { HexColorPicker } from 'react-colorful';
import * as Popover from '@radix-ui/react-popover';
import * as Accordion from '@radix-ui/react-accordion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Save, RotateCcw, Plus, Trash2, Settings, Layout, Palette } from 'lucide-react';
import { TooltipProvider } from '@radix-ui/react-tooltip';

interface HeaderFooterSettings {
  // Header settings
  headerEnabled: boolean;
  headerContent: string;
  headerTextColor: string;
  headerLogo?: string;
  headerLogoAlignment: 'left' | 'center' | 'right';
  headerLogoWidth: number;

  // Footer settings
  footerEnabled: boolean;
  footerContent: string;
  footerTextColor: string;
  footerShowSocialIcons: boolean;
  footerSocialLinks: {
    platform: string;
    url: string;
    enabled: boolean;
  }[];
  footerShowUnsubscribe: boolean;
  footerUnsubscribeText: string;
  footerUnsubscribeUrl: string;
  footerShowAddress: boolean;
  footerAddress: string;
  footerCopyrightText: string;
}

interface EmailHeaderFooterComponentProps {
  templateId: string;
  onHeaderFooterChange?: (settings: HeaderFooterSettings) => void;
  headerBgColor?: string;
  footerBgColor?: string;
}

const defaultHeaderFooterSettings: HeaderFooterSettings = {
  // Header defaults
  headerEnabled: true,
  headerContent: 'Company Name',
  headerTextColor: '#FFFFFF',
  headerLogo: '',
  headerLogoAlignment: 'center',
  headerLogoWidth: 200,

  // Footer defaults
  footerEnabled: true,
  footerContent: '',
  footerTextColor: '#FFFFFF',
  footerShowSocialIcons: true,
  footerSocialLinks: [
    { platform: 'facebook', url: 'https://facebook.com/', enabled: true },
    { platform: 'twitter', url: 'https://twitter.com/', enabled: true },
    { platform: 'instagram', url: 'https://instagram.com/', enabled: true },
    { platform: 'linkedin', url: 'https://linkedin.com/', enabled: false }
  ],
  footerShowUnsubscribe: true,
  footerUnsubscribeText: 'Unsubscribe',
  footerUnsubscribeUrl: '{{.unsubscribeUrl}}',
  footerShowAddress: true,
  footerAddress: '123 Main St, City, State 12345',
  footerCopyrightText: `© ${new Date().getFullYear()} Company Name. All Rights Reserved.`
};

function sanitizeColor(color: any, fallback = '#FFFFFF') {
  return (typeof color === 'string' && /^#([0-9A-F]{3}){1,2}$/i.test(color.trim()))
    ? color.trim()
    : fallback;
}

const EmailHeaderFooterComponent: React.FC<EmailHeaderFooterComponentProps> = ({
  templateId,
  onHeaderFooterChange,
  headerBgColor,
  footerBgColor
}) => {
  const [settings, setSettings] = useState<HeaderFooterSettings>(defaultHeaderFooterSettings);
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [hasChanges, setHasChanges] = useState<boolean>(false);
  const [toast, setToast] = useState<{ open: boolean, message: string, severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'success'
  });

  // Load settings when templateId changes
  useEffect(() => {
    if (templateId) {
      loadHeaderFooterSettings();
    }
  }, [templateId]);

  // Load header/footer settings from the database
  const loadHeaderFooterSettings = async () => {
    try {
      setLoading(true);

      // Get settings from API
      const data = await getTemplateHeaderFooter(templateId);

      if (data) {
        data.headerTextColor = sanitizeColor(data.headerTextColor, '#FFFFFF');
        data.footerTextColor = sanitizeColor(data.footerTextColor, '#FFFFFF');
        setSettings(data);
      } else {
        // Use defaults if no settings are found
        setSettings(defaultHeaderFooterSettings);
      }

      setLoading(false);
      setHasChanges(false);
    } catch (error) {
      console.error('Error loading header/footer settings:', error);
      showToast('error', 'Failed to load header and footer settings');
      setLoading(false);
    }
  };

  // Save header/footer settings to the database
  const saveHeaderFooterSettings = async () => {
    try {
      setSaving(true);

      // Update settings in database
      await updateTemplateHeaderFooter(templateId, settings);

      // Notify parent component
      if (onHeaderFooterChange) {
        onHeaderFooterChange(settings);
      }

      showToast('success', 'Header and footer settings saved successfully');
      setSaving(false);
      setHasChanges(false);
    } catch (error) {
      console.error('Error saving header/footer settings:', error);
      showToast('error', 'Failed to save header and footer settings');
      setSaving(false);
    }
  };

  // Reset to the last saved settings
  const resetSettings = () => {
    setSettings(defaultHeaderFooterSettings);
    setHasChanges(false);
  };

  // Handle form field changes
  const handleFormChange = (field: string, value: any) => {
    setSettings(prev => ({ ...prev, [field]: value }));
    setHasChanges(true);

    // Notify parent component of changes
    if (onHeaderFooterChange) {
      onHeaderFooterChange({ ...settings, [field]: value });
    }
  };

  // Handle social links changes
  const handleSocialLinkChange = (index: number, field: string, value: any) => {
    const updatedSocialLinks = [...settings.footerSocialLinks];
    updatedSocialLinks[index] = { ...updatedSocialLinks[index], [field]: value };
    handleFormChange('footerSocialLinks', updatedSocialLinks);
  };

  const addSocialLink = () => {
    const newLink = { platform: 'facebook', url: '', enabled: true };
    handleFormChange('footerSocialLinks', [...settings.footerSocialLinks, newLink]);
  };

  const removeSocialLink = (index: number) => {
    const updatedSocialLinks = settings.footerSocialLinks.filter((_, i) => i !== index);
    handleFormChange('footerSocialLinks', updatedSocialLinks);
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
      if (/^#(0-9A-Fa-f]{3}){1,2}$/i.test(newValue)) {
        onChange(newValue);
      }
    };

    const handleHexInputBlur = () => {
      // Ensure we have a valid hex color on blur
      if (!/^#(0-9A-Fa-f]{3}){1,2}$/i.test(localValue)) {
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

  if (loading) {
    return (
      <Card className="mb-6">
        <CardContent className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin h-8 w-8 text-indigo-500 mx-auto mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
            </div>
            <p className="text-gray-600 font-medium">Loading header & footer settings...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <TooltipProvider>
      <div className="w-full">
        <Card className="mb-6">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle className="flex items-center gap-2">
                <Layout className="w-5 h-5" />
                Email Header & Footer
              </CardTitle>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={resetSettings}
                  disabled={!hasChanges || loading || saving}
                  className="flex items-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset
                </Button>
                <Button
                  onClick={saveHeaderFooterSettings}
                  disabled={!hasChanges || loading}
                  className="flex items-center gap-2"
                >
                  {saving ? (
                    <>
                      <div className="animate-spin h-4 w-4">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                        </svg>
                      </div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            </div>
            <p className="text-gray-600 text-sm">
              Customize the header and footer of your email template. These settings will be applied to all exports.
            </p>
          </CardHeader>
          <CardContent>
            <Accordion.Root type="multiple" defaultValue={['header', 'footer']} className="w-full">
              {/* Header Settings */}
              <Accordion.Item value="header" className="mb-4 border rounded-lg">
                <Accordion.Header>
                  <Accordion.Trigger className="flex items-center gap-2 px-4 py-2 w-full text-left font-semibold">
                    <Settings className="w-4 h-4" /> Header Settings
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="px-4 pb-4 pt-2 space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="headerEnabled">Enable Header</Label>
                    <Switch
                      id="headerEnabled"
                      checked={settings.headerEnabled}
                      onCheckedChange={(checked) => handleFormChange('headerEnabled', checked)}
                    />
                  </div>

                  {settings.headerEnabled && (
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="headerContent">Header Content</Label>
                        <Textarea
                          id="headerContent"
                          value={settings.headerContent}
                          onChange={(e) => handleFormChange('headerContent', e.target.value)}
                          placeholder="Company name or headline"
                          rows={2}
                          className="mt-1"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          Text or HTML to display in the header. Use variables like {'{{.companyName}}'}.
                        </p>
                      </div>

                      <div>
                        <Label>Text Color</Label>
                        <div className="mt-1">
                          <ColorPicker
                            value={settings.headerTextColor}
                            onChange={(color) => handleFormChange('headerTextColor', color)}
                            label="Header text color"
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="headerLogo">Logo URL</Label>
                        <Input
                          id="headerLogo"
                          value={settings.headerLogo}
                          onChange={(e) => handleFormChange('headerLogo', e.target.value)}
                          placeholder="https://example.com/logo.png"
                          className="mt-1"
                        />
                      </div>

                      {settings.headerLogo && (
                        <div className="p-3 bg-gray-50 rounded-lg">
                          <p className="text-sm text-gray-500 mb-2">Logo Preview:</p>
                          <img
                            src={settings.headerLogo}
                            alt="Logo Preview"
                            className="max-w-full max-h-24"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjUwIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iNTAiIGZpbGw9IiNkZGQiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1zaXplPSIxMiIgdGV4dC1hbmNob3I9Im1pZGRsZSIgYWxpZ25tZW50LWJhc2VsaW5lPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZmlsbD0iIzY2NiI+SW1hZ2UgTm90IEZvdW5kPC90ZXh0Pjwvc3ZnPg==';
                            }}
                          />
                        </div>
                      )}

                      <div>
                        <Label htmlFor="headerLogoAlignment">Logo Alignment</Label>
                        <Select
                          value={settings.headerLogoAlignment}
                          onValueChange={(value) => handleFormChange('headerLogoAlignment', value)}
                        >
                          <SelectTrigger className="mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="left">Left</SelectItem>
                            <SelectItem value="center">Center</SelectItem>
                            <SelectItem value="right">Right</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="headerLogoWidth">Logo Width (px)</Label>
                        <Input
                          id="headerLogoWidth"
                          type="number"
                          min={50}
                          max={600}
                          value={settings.headerLogoWidth}
                          onChange={(e) => handleFormChange('headerLogoWidth', parseInt(e.target.value) || 200)}
                          className="mt-1"
                        />
                      </div>
                    </div>
                  )}
                </Accordion.Content>
              </Accordion.Item>

              {/* Footer Settings */}
              <Accordion.Item value="footer" className="mb-4 border rounded-lg">
                <Accordion.Header>
                  <Accordion.Trigger className="flex items-center gap-2 px-4 py-2 w-full text-left font-semibold">
                    <Settings className="w-4 h-4" /> Footer Settings
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="px-4 pb-4 pt-2 space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="footerEnabled">Enable Footer</Label>
                    <Switch
                      id="footerEnabled"
                      checked={settings.footerEnabled}
                      onCheckedChange={(checked) => handleFormChange('footerEnabled', checked)}
                    />
                  </div>

                  {settings.footerEnabled && (
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="footerContent">Footer Content</Label>
                        <Textarea
                          id="footerContent"
                          value={settings.footerContent}
                          onChange={(e) => handleFormChange('footerContent', e.target.value)}
                          placeholder="Optional custom footer content"
                          rows={2}
                          className="mt-1"
                        />
                      </div>

                      <div>
                        <Label>Text Color</Label>
                        <div className="mt-1">
                          <ColorPicker
                            value={settings.footerTextColor}
                            onChange={(color) => handleFormChange('footerTextColor', color)}
                            label="Footer text color"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <Label htmlFor="footerShowSocialIcons">Show Social Icons</Label>
                        <Switch
                          id="footerShowSocialIcons"
                          checked={settings.footerShowSocialIcons}
                          onCheckedChange={(checked) => handleFormChange('footerShowSocialIcons', checked)}
                        />
                      </div>

                      {settings.footerShowSocialIcons && (
                        <div className="p-4 border border-gray-200 rounded-lg space-y-3">
                          <Label className="font-medium">Social Links</Label>

                          {settings.footerSocialLinks.map((link, index) => (
                            <div key={index} className="flex items-center gap-2">
                              <Switch
                                checked={link.enabled}
                                onCheckedChange={(checked) => handleSocialLinkChange(index, 'enabled', checked)}
                                className="flex-shrink-0"
                              />

                              <Select
                                value={link.platform}
                                onValueChange={(value) => handleSocialLinkChange(index, 'platform', value)}
                              >
                                <SelectTrigger className="w-32">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="facebook">Facebook</SelectItem>
                                  <SelectItem value="twitter">Twitter</SelectItem>
                                  <SelectItem value="instagram">Instagram</SelectItem>
                                  <SelectItem value="linkedin">LinkedIn</SelectItem>
                                  <SelectItem value="youtube">YouTube</SelectItem>
                                </SelectContent>
                              </Select>

                              <Input
                                value={link.url}
                                onChange={(e) => handleSocialLinkChange(index, 'url', e.target.value)}
                                placeholder="https://"
                                className="flex-1"
                              />

                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeSocialLink(index)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          ))}

                          <Button
                            variant="outline"
                            onClick={addSocialLink}
                            className="w-full"
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Add Social Link
                          </Button>
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <Label htmlFor="footerShowUnsubscribe">Show Unsubscribe Link</Label>
                        <Switch
                          id="footerShowUnsubscribe"
                          checked={settings.footerShowUnsubscribe}
                          onCheckedChange={(checked) => handleFormChange('footerShowUnsubscribe', checked)}
                        />
                      </div>

                      {settings.footerShowUnsubscribe && (
                        <div className="p-4 border border-gray-200 rounded-lg space-y-3">
                          <div>
                            <Label htmlFor="footerUnsubscribeText">Unsubscribe Text</Label>
                            <Input
                              id="footerUnsubscribeText"
                              value={settings.footerUnsubscribeText}
                              onChange={(e) => handleFormChange('footerUnsubscribeText', e.target.value)}
                              placeholder="Unsubscribe"
                              className="mt-1"
                            />
                          </div>

                          <div>
                            <Label htmlFor="footerUnsubscribeUrl">Unsubscribe URL</Label>
                            <Input
                              id="footerUnsubscribeUrl"
                              value={settings.footerUnsubscribeUrl}
                              onChange={(e) => handleFormChange('footerUnsubscribeUrl', e.target.value)}
                              placeholder="https://example.com/unsubscribe?email={{.email}}"
                              className="mt-1"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                              Use the variable {'{{.unsubscribeUrl}}'} for personalized links
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <Label htmlFor="footerShowAddress">Show Address</Label>
                        <Switch
                          id="footerShowAddress"
                          checked={settings.footerShowAddress}
                          onCheckedChange={(checked) => handleFormChange('footerShowAddress', checked)}
                        />
                      </div>

                      {settings.footerShowAddress && (
                        <div>
                          <Label htmlFor="footerAddress">Company Address</Label>
                          <Textarea
                            id="footerAddress"
                            value={settings.footerAddress}
                            onChange={(e) => handleFormChange('footerAddress', e.target.value)}
                            placeholder="Company address and contact information"
                            rows={2}
                            className="mt-1"
                          />
                        </div>
                      )}

                      <div>
                        <Label htmlFor="footerCopyrightText">Copyright Text</Label>
                        <Input
                          id="footerCopyrightText"
                          value={settings.footerCopyrightText}
                          onChange={(e) => handleFormChange('footerCopyrightText', e.target.value)}
                          placeholder={`© ${new Date().getFullYear()} Company Name. All Rights Reserved.`}
                          className="mt-1"
                        />
                      </div>
                    </div>
                  )}
                </Accordion.Content>
              </Accordion.Item>
            </Accordion.Root>

            {/* Preview Section */}
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <h3 className="text-lg font-semibold mb-4">Preview</h3>
              <div className="border rounded-lg bg-white overflow-hidden">
                {/* Header Preview */}
                {settings.headerEnabled && (
                  <div
                    className="p-6 text-center"
                    style={{
                      backgroundColor: headerBgColor || '#33A8DF'
                    }}
                  >
                    {settings.headerLogo && (
                      <div
                        className="mb-3"
                        style={{ textAlign: settings.headerLogoAlignment }}
                      >
                        <img
                          src={settings.headerLogo}
                          alt="Logo"
                          className="max-h-20"
                          style={{ maxWidth: `${settings.headerLogoWidth}px` }}
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjUwIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iNTAiIGZpbGw9IiNkZGQiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1zaXplPSIxMiIgdGV4dC1hbmNob3I9Im1pZGRsZSIgYWxpZ25tZW50LWJhc2VsaW5lPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZmlsbD0iIzY2NiI+SW1hZ2UgTm90IEZvdW5kPC90ZXh0Pjwvc3ZnPg==';
                          }}
                        />
                      </div>
                    )}

                    {settings.headerContent && (
                      <div
                        className="text-2xl font-bold"
                        style={{ color: settings.headerTextColor }}
                      >
                        {settings.headerContent}
                      </div>
                    )}
                  </div>
                )}

                {/* Content Placeholder */}
                <div className="p-8 min-h-24 bg-white">
                  <div className="h-24 flex items-center justify-center bg-gray-50 rounded border border-dashed border-gray-300">
                    <span className="text-gray-500">Email Content Area</span>
                  </div>
                </div>

                {/* Footer Preview */}
                {settings.footerEnabled && (
                  <div
                    className="p-5 text-center text-sm"
                    style={{
                      backgroundColor: footerBgColor || '#33A8DF',
                      color: settings.footerTextColor
                    }}
                  >
                    {settings.footerContent && (
                      <div className="mb-4">
                        {settings.footerContent}
                      </div>
                    )}

                    {settings.footerShowSocialIcons && (
                      <div className="mb-4">
                        {settings.footerSocialLinks
                          .filter(link => link.enabled)
                          .map((link, index) => (
                            <span
                              key={`${link.platform}-${index}`}
                              className="inline-block mx-2 w-6 h-6 bg-white rounded-full text-center leading-6 text-gray-700"
                            >
                              {link.platform.charAt(0).toUpperCase()}
                            </span>
                          ))
                        }
                      </div>
                    )}

                    {settings.footerShowAddress && settings.footerAddress && (
                      <div className="mb-3 text-xs">
                        {settings.footerAddress}
                      </div>
                    )}

                    {settings.footerShowUnsubscribe && (
                      <div className="mb-3 text-xs">
                        <a
                          href="#"
                          className="underline"
                          style={{ color: settings.footerTextColor }}
                        >
                          {settings.footerUnsubscribeText}
                        </a>
                      </div>
                    )}

                    <div className="text-xs">
                      {settings.footerCopyrightText}
                    </div>
                  </div>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                This is a preview of your header and footer. Actual appearance may vary depending on email clients.
              </p>
            </div>
          </CardContent>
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

export default EmailHeaderFooterComponent;