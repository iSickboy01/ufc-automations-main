// src/components/editor/SocialLinksComponent.tsx
import React, { useState } from 'react';
import { Editor } from '@tiptap/react';
import { Share2, Facebook, Twitter, Instagram, Linkedin, Youtube } from 'lucide-react';

// Radix UI and shadcn/ui imports
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface SocialLink {
  platform: string;
  url: string;
  enabled: boolean;
}

interface SocialLinksComponentProps {
  editor: Editor | null;
}

const SocialLinksComponent: React.FC<SocialLinksComponentProps> = ({ editor }) => {
  const [isModalVisible, setIsModalVisible] = useState<boolean>(false);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([
    { platform: 'facebook', url: 'https://facebook.com/', enabled: true },
    { platform: 'twitter', url: 'https://twitter.com/', enabled: true },
    { platform: 'instagram', url: 'https://instagram.com/', enabled: true },
    { platform: 'linkedin', url: 'https://linkedin.com/', enabled: true },
    { platform: 'youtube', url: 'https://youtube.com/', enabled: false },
  ]);
  const [iconSize, setIconSize] = useState<string>('32px');
  const [iconSpacing, setIconSpacing] = useState<string>('10px');
  const [alignment, setAlignment] = useState<string>('center');
  const [style, setStyle] = useState<string>('colored');

  // Show the social links insertion modal
  const showModal = () => {
    setIsModalVisible(true);
  };

  // Handle modal cancel
  const handleCancel = () => {
    setIsModalVisible(false);
  };

  // Update social link URL
  const updateLinkUrl = (index: number, url: string) => {
    const updatedLinks = [...socialLinks];
    updatedLinks[index].url = url;
    setSocialLinks(updatedLinks);
  };

  // Toggle social link enabled state
  const toggleLinkEnabled = (index: number, enabled: boolean) => {
    const updatedLinks = [...socialLinks];
    updatedLinks[index].enabled = enabled;
    setSocialLinks(updatedLinks);
  };

  // Get icon content for each platform
  const getIconContent = (platform: string, style: string) => {
    // SVG icons for social platforms
    // Using Base64 encoded SVGs for maximum email client compatibility

    // Simple versions (just monochrome)
    const simpleIcons: Record<string, string> = {
      facebook: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGNsYXNzPSJsdWNpZGUgbHVjaWRlLWZhY2Vib29rIj48cGF0aCBkPSJNMTggMmgtM2EzIDMgMCAwIDAtMyAzdjNoLTN2NGgzdjNhOCA4IDAgMCAwIDggOCIvPjxwYXRoIGQ9Ik0xNSA5aDV2NGgtNW0wLTRzMi01LTItNWgtM2MtNSAwLTUgOC01IDh2M2MwIDUgMyA1IDMgNSIvPjwvc3ZnPg==',
      twitter: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGNsYXNzPSJsdWNpZGUgbHVjaWRlLXR3aXR0ZXIiPjxwYXRoIGQ9Ik0yMiA0cy0yLjkgMS4zLTUsMmMwIDAtMi42LTIuNS02LTFjMCAwLTMuMzEgMS40OTgtNC0uNSIvPjxwYXRoIGQ9Ik0yIDIyIDMuNSA5IDR2Mm4xNmw0LjkxNy02LjA0M0MxOS41LTIgMjIgNC41IDIyIDQuNXYzYzExLTQuNSA5LjUgNC41IDIgMTEuNXY0LjVsLTMtMWMtMS41LTMtOS0zLjUtOSAxWiIvPjwvc3ZnPg==',
      instagram: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGNsYXNzPSJsdWNpZGUgbHVjaWRlLWluc3RhZ3JhbSI+PHJlY3QgeD0iMiIgeT0iMiIgd2lkdGg9IjIwIiBoZWlnaHQ9IjIwIiByeD0iNSIgcnk9IjUiLz48cGF0aCBkPSJNMTYgMTEuMzdBNCA0IDAgMSAxIDEyLjYzIDhBNCA0IDAgMCAxIDE2IDExLjM3WiIvPjxsaW5lIHgxPSIxNy41IiB5MT0iNi41IiB4Mj0iMTcuNTEiIHkyPSI2LjUiLz48L3N2Zz4=',
      linkedin: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGNsYXNzPSJsdWNpZGUgbHVjaWRlLWxpbmtlZGluIj48cGF0aCBkPSJNMTYgOGE2IDYgMCAwIDEgNiA2djdoLTR2LTdhMiAyIDAgMCAwLTIuM0wyIDIxaC00di0xMmg0Ii8+PHBhdGggZD0iTTIgOGg0djEyaC00eiIvPjxwYXRoIGQ9Ik0yIDhoNC02YTIgMiAwIDAgMSAtMiJ2LTNyb3VuZCIvPjwvc3ZnPg==',
      youtube: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGNsYXNzPSJsdWNpZGUgbHVjaWRlLXlvdXR1YmUiPjxwYXRoIGQ9Ik0yMi41NCAxNmMuMzIgMS4yLjM3IDQuNi0uOTcgNS44Yy0xLjM1IDEuMjQtMTQuMDYgMS4yNC0xNS40NCAwcy0xLjMtNC42LS45OC01LjhjLjAxLS4wNC4wMi0uMDcuMDMtLjF2LS4yYzAgLjEyLS4wMi4xNC0uMDMuMi4zMi0xLjIuMzctNC42LS45Ny01LjgtMS4zNS0xLjI0LTE0LjA2LTEuMjQtMTUuNDQgMC0xLjM5IDEuMjMtMS4zIDQuNi0uOTggNS44Ii8+PHBvbHlnb24gcG9pbnRzPSIxMCAxNSAxNSAxMiAxMCA5IDEwIDE1Ii8+PC9zdmc+',
    };

    // Colored versions (colored backgrounds with white icons)
    const coloredBackgrounds: Record<string, string> = {
      facebook: '#1877F2',
      twitter: '#1DA1F2',
      instagram: '#E4405F',
      linkedin: '#0A66C2',
      youtube: '#FF0000',
    };

    // Circular versions (rounded)
    const circleStyle = 'border-radius: 50%; display: inline-block;';

    if (style === 'simple') {
      return `<img src="${simpleIcons[platform]}" alt="${platform}" style="width: ${iconSize}; height: ${iconSize}; filter: invert(0.5);">`;
    } else if (style === 'circle') {
      return `<div style="background-color: #f2f2f2; ${circleStyle} width: ${iconSize}; height: ${iconSize}; text-align: center; line-height: ${iconSize};">
                <img src="${simpleIcons[platform]}" alt="${platform}" style="width: calc(${iconSize} * 0.6); height: calc(${iconSize} * 0.6); vertical-align: middle; filter: invert(0.5);">
              </div>`;
    } else {
      // Default to colored
      return `<div style="background-color: ${coloredBackgrounds[platform]}; ${style === 'rounded' ? 'border-radius: 8px;' : ''} width: ${iconSize}; height: ${iconSize}; text-align: center; line-height: ${iconSize};">
                <img src="${simpleIcons[platform]}" alt="${platform}" style="width: calc(${iconSize} * 0.6); height: calc(${iconSize} * 0.6); vertical-align: middle; filter: invert(1);">
              </div>`;
    }
  };

  // Insert social links
  const insertSocialLinks = () => {
    if (!editor) return;

    const enabledLinks = socialLinks.filter(link => link.enabled);
    if (enabledLinks.length === 0) {
      return;
    }

    // Create the HTML for the social links
    let socialLinksHtml = `
      <div style="text-align: ${alignment}; margin: 20px 0;">
    `;

    enabledLinks.forEach((link, index) => {
      socialLinksHtml += `
        <a href="${link.url}" target="_blank" rel="noopener noreferrer" style="display: inline-block; margin: 0 ${iconSpacing};">
          ${getIconContent(link.platform, style)}
        </a>
      `;
    });

    socialLinksHtml += `
      </div>
    `;

    // Insert the HTML into the editor
    editor.chain().focus().insertContent(socialLinksHtml).run();
    setIsModalVisible(false);
  };

  // Get platform icon component
  const getPlatformIcon = (platform: string) => {
    const iconProps = { size: 24 };
    switch (platform) {
      case 'facebook':
        return <Facebook {...iconProps} className="text-[#1877F2]" />;
      case 'twitter':
        return <Twitter {...iconProps} className="text-[#1DA1F2]" />;
      case 'instagram':
        return <Instagram {...iconProps} className="text-[#E4405F]" />;
      case 'linkedin':
        return <Linkedin {...iconProps} className="text-[#0A66C2]" />;
      case 'youtube':
        return <Youtube {...iconProps} className="text-[#FF0000]" />;
      default:
        return <Share2 {...iconProps} />;
    }
  };

  if (!editor) return null;

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            onClick={showModal}
            className="flex items-center gap-2"
          >
            <Share2 className="w-4 h-4" />
            Social Links
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">Insert Social Media Links</TooltipContent>
      </Tooltip>

      <Dialog open={isModalVisible} onOpenChange={setIsModalVisible}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Insert Social Media Links</DialogTitle>
            <DialogDescription>
              Enable and configure social media links to add to your email template.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {socialLinks.map((link, index) => (
              <div key={index} className="flex items-center gap-3 p-3 border rounded-lg">
                <Checkbox
                  checked={link.enabled}
                  onCheckedChange={(checked) => toggleLinkEnabled(index, checked as boolean)}
                />

                <div className="flex items-center justify-center w-8 h-8">
                  {getPlatformIcon(link.platform)}
                </div>

                <div className="flex-1">
                  <Label className="block text-sm font-medium capitalize mb-1">
                    {link.platform}
                  </Label>
                  <Input
                    value={link.url}
                    onChange={(e) => updateLinkUrl(index, e.target.value)}
                    placeholder={`https://${link.platform}.com/yourprofile`}
                    disabled={!link.enabled}
                  />
                </div>
              </div>
            ))}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Icon Size</Label>
                <Select value={iconSize} onValueChange={setIconSize}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="24px">Small (24px)</SelectItem>
                    <SelectItem value="32px">Medium (32px)</SelectItem>
                    <SelectItem value="40px">Large (40px)</SelectItem>
                    <SelectItem value="48px">Extra Large (48px)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Icon Spacing</Label>
                <Select value={iconSpacing} onValueChange={setIconSpacing}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="5px">Compact (5px)</SelectItem>
                    <SelectItem value="10px">Normal (10px)</SelectItem>
                    <SelectItem value="15px">Wide (15px)</SelectItem>
                    <SelectItem value="20px">Extra Wide (20px)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Icon Style</Label>
              <RadioGroup value={style} onValueChange={setStyle} className="flex gap-2">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="colored" id="colored" />
                  <Label htmlFor="colored">Colored</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="rounded" id="rounded" />
                  <Label htmlFor="rounded">Rounded</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="circle" id="circle" />
                  <Label htmlFor="circle">Circle</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="simple" id="simple" />
                  <Label htmlFor="simple">Simple</Label>
                </div>
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label>Alignment</Label>
              <RadioGroup value={alignment} onValueChange={setAlignment} className="flex gap-2">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="left" id="left" />
                  <Label htmlFor="left">Left</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="center" id="center" />
                  <Label htmlFor="center">Center</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="right" id="right" />
                  <Label htmlFor="right">Right</Label>
                </div>
              </RadioGroup>
            </div>

            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-500 mb-2">Preview:</p>
              <div style={{ textAlign: alignment as React.CSSProperties['textAlign'] }}>
                {socialLinks
                  .map((link, originalIndex) => ({ ...link, originalIndex }))
                  .filter(link => link.enabled)
                  .map(({ platform, originalIndex }) => (
                    <div
                      key={`preview-${platform}-${originalIndex}`}
                      style={{ display: 'inline-block', margin: `0 ${iconSpacing}` }}
                      dangerouslySetInnerHTML={{ __html: getIconContent(platform, style) }}
                    />
                  ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button onClick={insertSocialLinks}>
              Insert
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default SocialLinksComponent;