// src/components/editor/EmailSectionsComponent.tsx
import React, { useState } from 'react';
import { Editor } from '@tiptap/react';
import {
  LayoutOutlined,
  DownOutlined,
  AppstoreOutlined,
  SplitCellsOutlined,
  DashOutlined,
  PoweroffOutlined
} from '@ant-design/icons';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { HexColorPicker } from 'react-colorful';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { LayoutGrid } from 'lucide-react';


interface EmailSectionsComponentProps {
  editor: Editor | null;
}

const EmailSectionsComponent: React.FC<EmailSectionsComponentProps> = ({ editor }) => {
  const [isModalVisible, setIsModalVisible] = useState<boolean>(false);
  const [currentSection, setCurrentSection] = useState<string>('');
  // Button settings
  const [buttonText, setButtonText] = useState<string>('Click Here');
  const [buttonUrl, setButtonUrl] = useState<string>('https://');
  const [buttonBgColor, setButtonBgColor] = useState<string>('#2563eb');
  const [buttonTextColor, setButtonTextColor] = useState<string>('#ffffff');
  const [buttonWidth, setButtonWidth] = useState<number>(200);
  const [buttonAlignment, setButtonAlignment] = useState<string>('center');
  // Divider settings
  const [dividerWidth, setDividerWidth] = useState<number>(100);
  const [dividerHeight, setDividerHeight] = useState<number>(1);
  const [dividerColor, setDividerColor] = useState<string>('#e5e7eb');
  // Header settings
  const [headerText, setHeaderText] = useState<string>('Section Header');
  const [headerSize, setHeaderSize] = useState<string>('h2');
  const [headerColor, setHeaderColor] = useState<string>('#111827');
  const [headerAlignment, setHeaderAlignment] = useState<string>('left');
  // Spacer settings
  const [spacerHeight, setSpacerHeight] = useState<number>(20);

  // Show the section insertion modal
  const showModal = (sectionType: string) => {
    setCurrentSection(sectionType);

    // Reset form values
    if (sectionType === 'button') {
      setButtonText('Click Here');
      setButtonUrl('https://');
      setButtonBgColor('#2563eb');
      setButtonTextColor('#ffffff');
      setButtonWidth(200);
      setButtonAlignment('center');
    } else if (sectionType === 'divider') {
      setDividerWidth(100);
      setDividerHeight(1);
      setDividerColor('#e5e7eb');
    } else if (sectionType === 'header') {
      setHeaderText('Section Header');
      setHeaderSize('h2');
      setHeaderColor('#111827');
      setHeaderAlignment('left');
    } else if (sectionType === 'spacer') {
      setSpacerHeight(20);
    }

    setIsModalVisible(true);
  };

  // Handle modal cancel
  const handleCancel = () => {
    setIsModalVisible(false);
  };

  // Insert CTA button
  const insertButton = () => {
    if (!editor) return;

    // Ensure we have a URL
    let finalUrl = buttonUrl;
    if (!finalUrl.startsWith('http')) {
      finalUrl = 'https://' + finalUrl;
    }

    // Create alignment style
    const alignStyle = buttonAlignment === 'center'
      ? 'display: block; margin: 0 auto; text-align: center;'
      : buttonAlignment === 'right'
        ? 'display: block; margin-left: auto; text-align: right;'
        : 'display: block; margin-right: auto; text-align: left;';

    // Create button HTML
    const buttonHtml = `
      <div style="${alignStyle} margin-top: 15px; margin-bottom: 15px;">
        <a href="${finalUrl}" 
          style="
            background-color: ${buttonBgColor}; 
            color: ${buttonTextColor}; 
            padding: 10px 20px; 
            text-decoration: none; 
            border-radius: 4px; 
            display: inline-block;
            font-weight: bold;
            text-align: center;
            width: ${buttonWidth}px;
            max-width: 100%;
          "
          target="_blank"
        >
          ${buttonText}
        </a>
      </div>
    `;

    editor.chain().focus().insertContent(buttonHtml).run();
    setIsModalVisible(false);
  };

  // Insert divider
  const insertDivider = () => {
    if (!editor) return;

    const dividerHtml = `
      <div style="width: 100%; padding: 10px 0;">
        <div style="
          width: ${dividerWidth}%; 
          height: ${dividerHeight}px; 
          background-color: ${dividerColor}; 
          margin: 0 auto;
        "></div>
      </div>
    `;

    editor.chain().focus().insertContent(dividerHtml).run();
    setIsModalVisible(false);
  };

  // Insert header
  const insertHeader = () => {
    if (!editor) return;

    const headingTag = headerSize; // h1, h2, h3, etc.

    const headerHtml = `
      <${headingTag} style="
        color: ${headerColor};
        text-align: ${headerAlignment};
        margin-top: 20px;
        margin-bottom: 10px;
      ">
        ${headerText}
      </${headingTag}>
    `;

    editor.chain().focus().insertContent(headerHtml).run();
    setIsModalVisible(false);
  };

  // Insert spacer
  const insertSpacer = () => {
    if (!editor) return;

    const spacerHtml = `
      <div style="height: ${spacerHeight}px; width: 100%; content: ' ';"></div>
    `;

    editor.chain().focus().insertContent(spacerHtml).run();
    setIsModalVisible(false);
  };

  // Handle the insertion of the selected section type
  const handleInsertSection = () => {
    switch (currentSection) {
      case 'button':
        insertButton();
        break;
      case 'divider':
        insertDivider();
        break;
      case 'header':
        insertHeader();
        break;
      case 'spacer':
        insertSpacer();
        break;
      default:
        setIsModalVisible(false);
    }
  };

  // Get modal content based on the current section type
  const getModalContent = () => {
    switch (currentSection) {
      case 'button':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Button Text</label>
              <Input
                value={buttonText}
                onChange={(e) => setButtonText(e.target.value)}
                placeholder="Click Here"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Button URL</label>
              <Input
                value={buttonUrl}
                onChange={(e) => setButtonUrl(e.target.value)}
                placeholder="https://example.com"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Background Color</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full" style={{ backgroundColor: buttonBgColor }}>
                      {buttonBgColor}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-48">
                    <HexColorPicker color={buttonBgColor} onChange={setButtonBgColor} />
                    <div className="mt-2 flex items-center gap-2">
                      <Input value={buttonBgColor} onChange={e => setButtonBgColor(e.target.value)} className="w-24" />
                    </div>
                  </PopoverContent>
                </Popover>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Text Color</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full" style={{ backgroundColor: buttonTextColor, color: '#000' }}>
                      {buttonTextColor}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-48">
                    <HexColorPicker color={buttonTextColor} onChange={setButtonTextColor} />
                    <div className="mt-2 flex items-center gap-2">
                      <Input value={buttonTextColor} onChange={e => setButtonTextColor(e.target.value)} className="w-24" />
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Button Width (px)</label>
              <Input type="number" min={100} max={600} value={buttonWidth} onChange={e => setButtonWidth(Number(e.target.value) || 200)} className="w-full" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Alignment</label>
              <RadioGroup value={buttonAlignment} onValueChange={setButtonAlignment} className="flex gap-4">
                <RadioGroupItem value="left" id="align-left" /> <label htmlFor="align-left">Left</label>
                <RadioGroupItem value="center" id="align-center" /> <label htmlFor="align-center">Center</label>
                <RadioGroupItem value="right" id="align-right" /> <label htmlFor="align-right">Right</label>
              </RadioGroup>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-200">
              <p className="text-sm text-gray-500 mb-2">Preview:</p>
              <div style={{ textAlign: buttonAlignment as React.CSSProperties['textAlign'] }}>
                <button
                  style={{
                    backgroundColor: buttonBgColor,
                    color: buttonTextColor,
                    padding: '10px 20px',
                    border: 'none',
                    borderRadius: '4px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    width: `${buttonWidth}px`,
                    maxWidth: '100%',
                  }}
                >
                  {buttonText}
                </button>
              </div>
            </div>
          </div>
        );

      case 'divider':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Width (%)</label>
              <Input type="number" min={10} max={100} value={dividerWidth} onChange={e => setDividerWidth(Number(e.target.value) || 100)} className="w-full" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Height (px)</label>
              <Input type="number" min={1} max={20} value={dividerHeight} onChange={e => setDividerHeight(Number(e.target.value) || 1)} className="w-full" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full" style={{ backgroundColor: dividerColor }}>
                    {dividerColor}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-48">
                  <HexColorPicker color={dividerColor} onChange={setDividerColor} />
                  <div className="mt-2 flex items-center gap-2">
                    <Input value={dividerColor} onChange={e => setDividerColor(e.target.value)} className="w-24" />
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-200">
              <p className="text-sm text-gray-500 mb-2">Preview:</p>
              <div style={{ width: '100%', padding: '10px 0' }}>
                <div style={{
                  width: `${dividerWidth}%`,
                  height: `${dividerHeight}px`,
                  backgroundColor: dividerColor,
                  margin: '0 auto',
                }}></div>
              </div>
            </div>
          </div>
        );

      case 'header':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Header Text</label>
              <Input
                value={headerText}
                onChange={(e) => setHeaderText(e.target.value)}
                placeholder="Section Header"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Header Size</label>
              <Select value={headerSize} onValueChange={setHeaderSize}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="h1">H1 - Large</SelectItem>
                  <SelectItem value="h2">H2 - Medium</SelectItem>
                  <SelectItem value="h3">H3 - Small</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Text Color</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full" style={{ backgroundColor: headerColor }}>
                    {headerColor}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-48">
                  <HexColorPicker color={headerColor} onChange={setHeaderColor} />
                  <div className="mt-2 flex items-center gap-2">
                    <Input value={headerColor} onChange={e => setHeaderColor(e.target.value)} className="w-24" />
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Alignment</label>
              <RadioGroup value={headerAlignment} onValueChange={setHeaderAlignment} className="flex gap-4">
                <RadioGroupItem value="left" id="header-align-left" /> <label htmlFor="header-align-left">Left</label>
                <RadioGroupItem value="center" id="header-align-center" /> <label htmlFor="header-align-center">Center</label>
                <RadioGroupItem value="right" id="header-align-right" /> <label htmlFor="header-align-right">Right</label>
              </RadioGroup>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-200">
              <p className="text-sm text-gray-500 mb-2">Preview:</p>
              <div>
                {headerSize === 'h1' && (
                  <h1 style={{ color: headerColor, textAlign: headerAlignment as any }}>
                    {headerText}
                  </h1>
                )}
                {headerSize === 'h2' && (
                  <h2 style={{ color: headerColor, textAlign: headerAlignment as any }}>
                    {headerText}
                  </h2>
                )}
                {headerSize === 'h3' && (
                  <h3 style={{ color: headerColor, textAlign: headerAlignment as any }}>
                    {headerText}
                  </h3>
                )}
              </div>
            </div>
          </div>
        );

      case 'spacer':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Height (px)</label>
              <Input type="number" min={5} max={100} value={spacerHeight} onChange={e => setSpacerHeight(Number(e.target.value) || 20)} className="w-full" />
            </div>

            <div className="mt-4 pt-4 border-t border-gray-200">
              <p className="text-sm text-gray-500 mb-2">Preview:</p>
              <div className="border border-dashed border-gray-300 relative">
                <div style={{ height: `${spacerHeight}px` }}></div>
                <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-xs">
                  Spacer: {spacerHeight}px
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  // Dropdown menu items for the email section types
  const items = [
    {
      key: 'button',
      label: 'Call-to-Action Button',
      icon: <PoweroffOutlined />,
      onClick: () => showModal('button'),
    },
    {
      key: 'divider',
      label: 'Divider',
      icon: <DashOutlined />,
      onClick: () => showModal('divider'),
    },
    {
      key: 'header',
      label: 'Section Header',
      icon: <AppstoreOutlined />,
      onClick: () => showModal('header'),
    },
    {
      key: 'spacer',
      label: 'Spacer',
      icon: <SplitCellsOutlined />,
      onClick: () => showModal('spacer'),
    },
  ];

  if (!editor) return null;

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="flex items-center gap-2">
                  <LayoutGrid className="w-4 h-4" />
                  Email Sections
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="bg-white">
                <DropdownMenuItem onSelect={() => showModal('button')}>
                  <span className="flex items-center gap-2">
                    <PoweroffOutlined className="w-4 h-4" /> Call-to-Action Button
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => showModal('divider')}>
                  <span className="flex items-center gap-2">
                    <DashOutlined className="w-4 h-4" /> Divider
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => showModal('header')}>
                  <span className="flex items-center gap-2">
                    <AppstoreOutlined className="w-4 h-4" /> Section Header
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => showModal('spacer')}>
                  <span className="flex items-center gap-2">
                    <SplitCellsOutlined className="w-4 h-4" /> Spacer
                  </span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </TooltipTrigger>
          <TooltipContent side="bottom">Insert Email Sections</TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <Dialog open={isModalVisible} onOpenChange={setIsModalVisible}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {currentSection === 'button' && 'Insert Button'}
              {currentSection === 'divider' && 'Insert Divider'}
              {currentSection === 'header' && 'Insert Header'}
              {currentSection === 'spacer' && 'Insert Spacer'}
            </DialogTitle>
            <DialogDescription>
              {currentSection === 'button' && 'Configure and insert a call-to-action button.'}
              {currentSection === 'divider' && 'Configure and insert a divider.'}
              {currentSection === 'header' && 'Configure and insert a section header.'}
              {currentSection === 'spacer' && 'Insert vertical space.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {currentSection === 'button' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Button Text</label>
                  <Input value={buttonText} onChange={e => setButtonText(e.target.value)} placeholder="Click Here" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Button URL</label>
                  <Input value={buttonUrl} onChange={e => setButtonUrl(e.target.value)} placeholder="https://example.com" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Background Color</label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full" style={{ backgroundColor: buttonBgColor }}>
                          {buttonBgColor}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-48">
                        <HexColorPicker color={buttonBgColor} onChange={setButtonBgColor} />
                        <div className="mt-2 flex items-center gap-2">
                          <Input value={buttonBgColor} onChange={e => setButtonBgColor(e.target.value)} className="w-24" />
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Text Color</label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full" style={{ backgroundColor: buttonTextColor, color: '#000' }}>
                          {buttonTextColor}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-48">
                        <HexColorPicker color={buttonTextColor} onChange={setButtonTextColor} />
                        <div className="mt-2 flex items-center gap-2">
                          <Input value={buttonTextColor} onChange={e => setButtonTextColor(e.target.value)} className="w-24" />
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Button Width (px)</label>
                  <Input type="number" min={100} max={600} value={buttonWidth} onChange={e => setButtonWidth(Number(e.target.value) || 200)} className="w-full" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Alignment</label>
                  <RadioGroup value={buttonAlignment} onValueChange={setButtonAlignment} className="flex gap-4">
                    <RadioGroupItem value="left" id="align-left" /> <label htmlFor="align-left">Left</label>
                    <RadioGroupItem value="center" id="align-center" /> <label htmlFor="align-center">Center</label>
                    <RadioGroupItem value="right" id="align-right" /> <label htmlFor="align-right">Right</label>
                  </RadioGroup>
                </div>
              </>
            )}
            {currentSection === 'divider' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Divider Width (%)</label>
                  <Input type="number" min={10} max={100} value={dividerWidth} onChange={e => setDividerWidth(Number(e.target.value) || 100)} className="w-full" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Divider Height (px)</label>
                  <Input type="number" min={1} max={10} value={dividerHeight} onChange={e => setDividerHeight(Number(e.target.value) || 1)} className="w-full" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Divider Color</label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full" style={{ backgroundColor: dividerColor }}>
                        {dividerColor}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-48">
                      <HexColorPicker color={dividerColor} onChange={setDividerColor} />
                      <div className="mt-2 flex items-center gap-2">
                        <Input value={dividerColor} onChange={e => setDividerColor(e.target.value)} className="w-24" />
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
              </>
            )}
            {currentSection === 'header' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Header Text</label>
                  <Input value={headerText} onChange={e => setHeaderText(e.target.value)} placeholder="Section Header" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Header Size</label>
                  <Select value={headerSize} onValueChange={setHeaderSize}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      <SelectItem value="h1">H1</SelectItem>
                      <SelectItem value="h2">H2</SelectItem>
                      <SelectItem value="h3">H3</SelectItem>
                      <SelectItem value="h4">H4</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Header Color</label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full" style={{ backgroundColor: headerColor }}>
                        {headerColor}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-48">
                      <HexColorPicker color={headerColor} onChange={setHeaderColor} />
                      <div className="mt-2 flex items-center gap-2">
                        <Input value={headerColor} onChange={e => setHeaderColor(e.target.value)} className="w-24" />
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Alignment</label>
                  <RadioGroup value={headerAlignment} onValueChange={setHeaderAlignment} className="flex gap-4">
                    <RadioGroupItem value="left" id="header-align-left" /> <label htmlFor="header-align-left">Left</label>
                    <RadioGroupItem value="center" id="header-align-center" /> <label htmlFor="header-align-center">Center</label>
                    <RadioGroupItem value="right" id="header-align-right" /> <label htmlFor="header-align-right">Right</label>
                  </RadioGroup>
                </div>
              </>
            )}
            {currentSection === 'spacer' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Spacer Height (px)</label>
                <Input type="number" min={1} max={200} value={spacerHeight} onChange={e => setSpacerHeight(Number(e.target.value) || 20)} className="w-full" />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleCancel}>Cancel</Button>
            <Button variant="default" onClick={handleInsertSection}>Insert</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default EmailSectionsComponent;