// src/components/editor/EmailTableComponent.tsx
import React, { useState } from 'react';
import { Editor } from '@tiptap/react';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { HexColorPicker } from 'react-colorful';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table as LucideTable, Plus, Minus, Trash2 } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface EmailTableComponentProps {
  editor: Editor | null;
}

const EmailTableComponent: React.FC<EmailTableComponentProps> = ({ editor }) => {
  const [isModalVisible, setIsModalVisible] = useState<boolean>(false);
  const [rows, setRows] = useState<number>(3);
  const [cols, setCols] = useState<number>(3);
  const [hasHeader, setHasHeader] = useState<boolean>(true);
  const [borderStyle, setBorderStyle] = useState<string>('solid');
  const [borderWidth, setBorderWidth] = useState<number>(1);
  const [borderColor, setBorderColor] = useState<string>('#e2e8f0');
  const [cellPadding, setCellPadding] = useState<number>(10);
  const [tableWidth, setTableWidth] = useState<string>('100%');
  const [headerBgColor, setHeaderBgColor] = useState<string>('#f8fafc');
  const [stripedRows, setStripedRows] = useState<boolean>(false);
  const [stripedColor, setStripedColor] = useState<string>('#f1f5f9');

  // Show the table insertion modal
  const showModal = () => {
    setIsModalVisible(true);
    // Reset to default values
    setRows(3);
    setCols(3);
    setHasHeader(true);
    setBorderStyle('solid');
    setBorderWidth(1);
    setBorderColor('#e2e8f0');
    setCellPadding(10);
    setTableWidth('100%');
    setHeaderBgColor('#f8fafc');
    setStripedRows(false);
    setStripedColor('#f1f5f9');
  };

  // Handle modal cancel
  const handleCancel = () => {
    setIsModalVisible(false);
  };

  // Insert table
  const insertTable = () => {
    if (!editor) return;

    // Generate the HTML table directly for better email client compatibility
    let tableHtml = `<table style="width: ${tableWidth}; border-collapse: collapse; margin: 15px 0;">`;

    // Add header row if requested
    if (hasHeader) {
      tableHtml += '<thead>';
      tableHtml += '<tr>';
      for (let i = 0; i < cols; i++) {
        tableHtml += `
          <th style="
            border: ${borderWidth}px ${borderStyle} ${borderColor}; 
            padding: ${cellPadding}px; 
            background-color: ${headerBgColor};
            text-align: left;
            font-weight: bold;
          ">
            Header ${i + 1}
          </th>
        `;
      }
      tableHtml += '</tr>';
      tableHtml += '</thead>';
    }

    // Add body rows
    tableHtml += '<tbody>';
    for (let r = 0; r < rows; r++) {
      const isEvenRow = r % 2 === 1;
      const rowBgColor = stripedRows && isEvenRow ? stripedColor : 'transparent';

      tableHtml += '<tr>';
      for (let c = 0; c < cols; c++) {
        tableHtml += `
          <td style="
            border: ${borderWidth}px ${borderStyle} ${borderColor}; 
            padding: ${cellPadding}px;
            background-color: ${rowBgColor};
          ">
            Cell ${r + 1}-${c + 1}
          </td>
        `;
      }
      tableHtml += '</tr>';
    }
    tableHtml += '</tbody>';
    tableHtml += '</table>';

    // Insert the HTML table
    editor.chain().focus().insertContent(tableHtml).run();
    setIsModalVisible(false);
  };

  const tableControls = () => {
    if (!editor) return null;

    return (
      <div className="flex space-x-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              onClick={showModal}
              className="flex items-center justify-center"
            >
              <LucideTable className="w-4 h-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">Insert Table</TooltipContent>
        </Tooltip>

        {editor.isActive('table') && (
          <>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => editor.chain().focus().addRowAfter().run()}
                  className="flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Add Row Below</TooltipContent>
            </Tooltip>
            {/* Add more controls as needed, e.g., delete row, add column, etc. */}
          </>
        )}
      </div>
    );
  };

  if (!editor) return null;

  return (
    <>
      {tableControls()}

      <Dialog open={isModalVisible} onOpenChange={setIsModalVisible}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Insert Email-Friendly Table</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Rows</label>
              <Input type="number" min={1} max={20} value={rows} onChange={e => setRows(Number(e.target.value) || 3)} className="w-full" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Columns</label>
              <Input type="number" min={1} max={10} value={cols} onChange={e => setCols(Number(e.target.value) || 3)} className="w-full" />
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Table Width</label>
            <Select value={tableWidth} onValueChange={setTableWidth}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-white">
                <SelectItem value="100%">Full Width (100%)</SelectItem>
                <SelectItem value="75%">Three Quarters (75%)</SelectItem>
                <SelectItem value="50%">Half Width (50%)</SelectItem>
                <SelectItem value="auto">Auto Width</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="mb-4 flex items-center justify-between">
            <label className="block text-sm font-medium text-gray-700 mb-1">Include Header Row</label>
            <Switch checked={hasHeader} onCheckedChange={setHasHeader} />
          </div>
          {hasHeader && (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Header Background Color</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full" style={{ backgroundColor: headerBgColor }}>
                    {headerBgColor}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-48">
                  <HexColorPicker color={headerBgColor} onChange={setHeaderBgColor} />
                  <div className="mt-2 flex items-center gap-2">
                    <Input value={headerBgColor} onChange={e => setHeaderBgColor(e.target.value)} className="w-24" />
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          )}
          <div className="mb-4 flex items-center justify-between">
            <label className="block text-sm font-medium text-gray-700 mb-1">Striped Rows</label>
            <Switch checked={stripedRows} onCheckedChange={setStripedRows} />
          </div>
          {stripedRows && (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Striped Row Color</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full" style={{ backgroundColor: stripedColor }}>
                    {stripedColor}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-48">
                  <HexColorPicker color={stripedColor} onChange={setStripedColor} />
                  <div className="mt-2 flex items-center gap-2">
                    <Input value={stripedColor} onChange={e => setStripedColor(e.target.value)} className="w-24" />
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          )}
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Border Style</label>
              <Select value={borderStyle} onValueChange={setBorderStyle}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="solid">Solid</SelectItem>
                  <SelectItem value="dashed">Dashed</SelectItem>
                  <SelectItem value="dotted">Dotted</SelectItem>
                  <SelectItem value="none">None</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Border Width (px)</label>
              <Input type="number" min={0} max={5} value={borderWidth} onChange={e => setBorderWidth(Number(e.target.value) || 1)} className="w-full" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Border Color</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full" style={{ backgroundColor: borderColor }}>
                    {borderColor}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-48">
                  <HexColorPicker color={borderColor} onChange={setBorderColor} />
                  <div className="mt-2 flex items-center gap-2">
                    <Input value={borderColor} onChange={e => setBorderColor(e.target.value)} className="w-24" />
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Cell Padding (px)</label>
            <Input type="number" min={0} max={40} value={cellPadding} onChange={e => setCellPadding(Number(e.target.value) || 10)} className="w-full" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleCancel}>Cancel</Button>
            <Button variant="default" onClick={insertTable}>Insert Table</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default EmailTableComponent;

