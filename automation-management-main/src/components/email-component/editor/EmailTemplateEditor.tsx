// Modified version of EmailTemplateEditor.tsx with key prop to force re-render

"use client"
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import TextAlign from '@tiptap/extension-text-align'
import Link from '@tiptap/extension-link'
import Image from '@tiptap/extension-image'
import Color from '@tiptap/extension-color'
import TextStyle from '@tiptap/extension-text-style'
import { useState, useEffect, useCallback, useRef } from 'react'
import { Node } from '@tiptap/core'
import type { PreviewData } from '@/types/email-templates'
import {
  updatePreviewData
} from '@/services/emailTemplateService';
import ExportOptionsComponent from '@/components/email-component/editor/sections/export/ExportOptionsComponent';

import ImageUploadComponent from '@/components/email-component/editor/sections/ImageUploadComponent';
import EmailSectionsComponent from '@/components/email-component/editor/sections/EmailSectionsComponent';
import EmailTableComponent from '@/components/email-component/editor/sections/EmailTableComponent';
import SocialLinksComponent from '@/components/email-component/editor/sections/SocialLinksComponent';

// Import Ant Design components
import { Button } from '@/components/ui/button';
import * as Tooltip from '@radix-ui/react-tooltip';
import { Bold, Italic, Heading2, Heading3, AlignLeft, AlignCenter, AlignRight, ListOrdered, List, Link as LinkIcon, Eye, EyeOff, Save } from 'lucide-react';
import UniversalVariableSelector from './variables/UniversalVariableSelector'
import EmailTemplateBackgroundEditor from './background/EmailTemplateBackgroundEditor'
import TableRow from '@tiptap/extension-table-row'
import TableHeader from '@tiptap/extension-table-header'
import TableCell from '@tiptap/extension-table-cell'
import Table from '@tiptap/extension-table'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardHeader, CardContent, CardFooter, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { TooltipProvider } from '@radix-ui/react-tooltip';

// Import Material UI components for toast notifications
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { Extension } from '@tiptap/core';

// Custom FontFamily extension
const FontFamily = Extension.create({
  name: 'fontFamily',
  addGlobalAttributes() {
    return [
      {
        types: ['textStyle'],
        attributes: {
          fontFamily: {
            default: null,
            parseHTML: element => element.style.fontFamily || null,
            renderHTML: attributes => {
              if (!attributes.fontFamily) {
                return {};
              }
              return {
                style: `font-family: ${attributes.fontFamily}`,
              };
            },
          },
        },
      },
    ];
  },
});

// Minimal custom FontSize extension
const FontSize = Extension.create({
  name: 'fontSize',
  addGlobalAttributes() {
    return [
      {
        types: ['textStyle'],
        attributes: {
          fontSize: {
            default: null,
            parseHTML: element => element.style.fontSize || null,
            renderHTML: attributes => {
              if (!attributes.fontSize) {
                return {};
              }
              return {
                style: `font-size: ${attributes.fontSize}`,
              };
            },
          },
        },
      },
    ];
  },
});

// Define custom variable node
const Variable = Node.create({
  name: 'variable',
  group: 'inline',
  inline: true,
  atom: false, // Changed to false to allow text styling inheritance

  addAttributes() {
    return {
      name: {
        default: '',
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-type="variable"]',
        getAttrs: el => ({
          name: (el as HTMLElement).getAttribute('data-name') || '',
        }),
      },
      {
        tag: 'span',
        getAttrs: el => {
          const text = (el as HTMLElement).textContent || '';
          // Match both {{contact.variableName}} and {{variableName}} formats
          // Allow dots, underscores, and alphanumeric characters in variable names
          const match = text.match(/\{\{(?:contact\.)?([a-zA-Z0-9_.]+)\}\}/);
          if (match) {
            return { name: match[1] };
          }
          return false;
        },
      },
    ]
  },

  renderHTML({ node }) {
    const variableName = node.attrs.name;
    // Check if the variable name already has the contact. prefix
    const displayName = variableName.startsWith('contact.') 
      ? variableName 
      : `contact.${variableName}`;
    
    return [
      'span',
      {
        'data-type': 'variable',
        'data-name': variableName,
        class: 'variable bg-blue-100 text-blue-700 px-1 py-0.5 rounded',
      },
      `{{${displayName}}}`,
    ]
  },
})

interface EmailTemplateEditorProps {
  initialContent?: string;
  templateId?: string;
  templateName?: string;
  originalTemplateName?: string;
  availableVariables?: string[];
  onHtmlChange?: (html: string) => void;
  previewData?: PreviewData;
  onVariablesChange?: (variables: string[]) => void;
  onTemplateUpdated?: () => void;
}

const EmailTemplateEditor: React.FC<EmailTemplateEditorProps> = ({
  initialContent = '',
  templateId = 'default-template',
  templateName = '',
  originalTemplateName = '',
  availableVariables = ['firstName', 'lastName', 'companyName', 'email'],
  onHtmlChange,
  previewData = {},
  onVariablesChange,
  onTemplateUpdated,
}) => {
  const [isMounted, setIsMounted] = useState<boolean>(false)
  const [htmlOutput, setHtmlOutput] = useState<string>('')
  const [previewMode, setPreviewMode] = useState<boolean>(false)
  const [localPreviewData, setLocalPreviewData] = useState<PreviewData>(previewData)
  const [variables, setVariables] = useState<string[]>([])

  const [tabValue, setTabValue] = useState('content');

  // Toast notification state
  const [toast, setToast] = useState<{ open: boolean, message: string, severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success'
  });

  // Save loading state
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Ref to hold the variable selector refresh function
  const variableSelectorRefreshRef = useRef<(() => Promise<void>) | null>(null);


  const editor = useEditor({
    extensions: [
      StarterKit,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Placeholder.configure({
        placeholder: 'Type your email template here...',
      }),
      Link.configure({
        openOnClick: false,
      }),
      Image, // Add this
      Table.configure({ // Add these table extensions
        resizable: false,
      }),
      TableRow,
      TableHeader,
      TableCell,
      TextStyle,
      Color,
      FontFamily,
      FontSize,
      Variable,
    ],
    content: initialContent,
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      setHtmlOutput(html);
      if (onHtmlChange) {
        onHtmlChange(html);
      }
      localStorage.setItem(`email-template-${templateId}`, html);
    },
  })

  // Only call editor.commands.setContent if the content is actually different
  useEffect(() => {
    if (editor && initialContent && editor.getHTML() !== initialContent) {
      // Convert plain text variables to proper Variable nodes before setting content
      const processedContent = convertPlainTextVariablesToNodes(initialContent);
      editor.commands.setContent(processedContent);
    }
  }, [editor, initialContent, templateId]);

  // Function to convert plain text variables to proper Variable nodes
  const convertPlainTextVariablesToNodes = (html: string): string => {
    if (!html) return html;

    // Create a temporary DOM element to parse the HTML
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Function to process text nodes and convert variables
    const processTextNodes = (node: any) => {
      if (node.nodeType === 3) { // TEXT_NODE
        const text = node.textContent || '';
        // Match both {{contact.variableName}} and {{variableName}} formats
        const variableRegex = /\{\{(?:contact\.)?([a-zA-Z0-9_.]+)\}\}/g;

        if (variableRegex.test(text)) {
          // Reset regex for reuse
          variableRegex.lastIndex = 0;

          const parent = node.parentNode;
          if (parent) {
            const parts = text.split(variableRegex);
            const matches = text.match(variableRegex) || [];

            // Clear the text node
            node.textContent = '';

            // Add parts and variables
            for (let i = 0; i < parts.length; i++) {
              // Add text part
              if (parts[i]) {
                const textNode = doc.createTextNode(parts[i]);
                parent.insertBefore(textNode, node);
              }

              // Add variable if there is one
              if (i < matches.length) {
                // Extract variable name from both formats
                const variableMatch = matches[i].match(/\{\{(?:contact\.)?([a-zA-Z0-9_.]+)\}\}/);
                if (variableMatch) {
                  const variableName = variableMatch[1].trim();
                  const variableSpan = doc.createElement('span');
                  variableSpan.setAttribute('data-type', 'variable');
                  variableSpan.setAttribute('data-name', variableName);
                  variableSpan.className = 'variable bg-blue-100 text-blue-700 px-1 py-0.5 rounded';
                  variableSpan.textContent = `{{contact.${variableName}}}`;
                  parent.insertBefore(variableSpan, node);
                }
              }
            }

            // Remove the original empty text node
            parent.removeChild(node);
          }
        }
      } else if (node.nodeType === 1) { // ELEMENT_NODE
        // Recursively process child nodes
        const children = Array.from(node.childNodes);
        children.forEach(processTextNodes);
      }
    };

    // Process all nodes in the document
    processTextNodes(doc.body);

    return doc.body.innerHTML;
  };




  // Handle Next.js hydration
  useEffect(() => {
    setIsMounted(true)

    // Load saved template if available
    const savedTemplate = localStorage.getItem(`email-template-${templateId}`);
    if (savedTemplate && editor && !initialContent) {
      // Convert plain text variables to proper Variable nodes before setting content
      const processedContent = convertPlainTextVariablesToNodes(savedTemplate);
      editor.commands.setContent(processedContent);
    }

    // Only initialize variables if they haven't been set yet and we don't have a templateId
    if (variables.length === 0 && (!templateId || templateId === 'default-template')) {
      setVariables(availableVariables);
    }
  }, [editor, initialContent, templateId]); // Removed availableVariables from dependencies

  // Update local preview data when prop changes
  useEffect(() => {
    setLocalPreviewData(previewData);
  }, [previewData]);

  // Load variables for the template when templateId changes
  useEffect(() => {
    const loadTemplateVariables = async () => {
      if (templateId && templateId !== 'default-template') {
        try {
          const { getTemplateVariableUsage } = await import('@/services/universalVariableService');
          const variableUsage = await getTemplateVariableUsage(templateId);
          const variableKeys = variableUsage.map(u => u.variable?.key || '').filter(Boolean);
          setVariables(variableKeys);
        } catch (error) {
          console.error('Error loading template variables:', error);
          // Fallback to availableVariables if loading fails
          setVariables(availableVariables);
        }
      } else {
        // For default template, use availableVariables
        setVariables(availableVariables);
      }
    };

    loadTemplateVariables();
  }, [templateId, availableVariables]);

  // Insert variable at cursor position
  const insertVariable = useCallback((variableName: string) => {
    if (!editor) return;

    // Get current text styling at cursor position
    const currentMarks = editor.getAttributes('textStyle');

    editor
      .chain()
      .focus()
      .insertContent({
        type: 'variable',
        attrs: { name: variableName },
        marks: [
          // Apply current text styling to the variable
          { type: 'textStyle', attrs: currentMarks }
        ]
      })
      .run();
  }, [editor])

  // Add function to handle variable changes from UniversalVariableSelector
  const handleVariablesChange = useCallback((newVariables: string[]) => {
    setVariables(newVariables);
    if (onVariablesChange) {
      onVariablesChange(newVariables);
    }
  }, [onVariablesChange]);

  // Add function to insert variable and add to usage if not already added
  const insertVariableAndAddToUsage = useCallback(async (variableName: string) => {
    // Insert the variable into the editor
    insertVariable(variableName);
    
    // Auto-save the template after inserting variable
    setTimeout(async () => {
      if (editor && templateId && templateId !== 'default-template') {
        try {
          const currentHtml = editor.getHTML();
          const response = await fetch(`/api/templates/${templateId}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              defaultContent: currentHtml,
            }),
          });
          
          if (response.ok) {
            // Create a simple success toast without using showToast (to avoid dependency issues)
            setToast({
              open: true,
              message: `Variable {{contact.${variableName}}} inserted and template saved`,
              severity: 'success'
            });
          } else {
            throw new Error('Failed to save template');
          }
        } catch (error) {
          console.error('Error auto-saving template after variable insertion:', error);
          setToast({
            open: true,
            message: 'Variable inserted but failed to save template',
            severity: 'error'
          });
        }
      } else {
        setToast({
          open: true,
          message: `Variable {{contact.${variableName}}} inserted`,
          severity: 'success'
        });
      }
    }, 500); // Small delay to ensure editor content is updated
  }, [editor, insertVariable, templateId]);

  // Add function to extract variables from HTML content
  const extractVariablesFromContent = useCallback((html: string): string[] => {
    
    if (!html) return [];
    
    const variables: string[] = [];
    
    // Method 1: Extract from data-name attributes (Tiptap Variable nodes)
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const variableSpans = doc.querySelectorAll('span[data-type="variable"][data-name]');
    
    variableSpans.forEach(span => {
      const variableName = span.getAttribute('data-name');
      if (variableName && !variables.includes(variableName)) {
        variables.push(variableName);
      }
    });
    
    // Method 2: Extract from text content (fallback for plain text variables)
    const variableRegex = /\{\{(?:contact\.)?([a-zA-Z0-9_.]+)\}\}/g;
    let match;
    
    while ((match = variableRegex.exec(html)) !== null) {
      const variableName = match[1].trim();
      if (variableName && !variables.includes(variableName)) {
        variables.push(variableName);
      }
    }
    
    return variables;
  }, []);

  // Add function to sync template variable usage based on content
  const syncTemplateVariables = useCallback(async (content: string) => {
    if (!templateId || templateId === 'default-template') return;

    try {
      // Extract variables from content
      const contentVariables = extractVariablesFromContent(content);
      
      // Get all available variables to map keys to IDs
      const { getAllUniversalVariables } = await import('@/services/universalVariableService');
      const [standardVars, customVars] = await Promise.all([
        getAllUniversalVariables('standard'),
        getAllUniversalVariables('custom')
      ]);
      const allVariables = [...standardVars, ...customVars];
      
      // Get current template usage
      const { getTemplateVariableUsage, addTemplateVariableUsage, removeTemplateVariableUsage } = await import('@/services/universalVariableService');
      const currentUsage = await getTemplateVariableUsage(templateId);
      
      // Find variables to add (in content but not in usage)
      const currentVariableKeys = currentUsage.map(u => u.variable?.key || '').filter(Boolean);
      
      // Enhanced matching - try exact match first, then flexible matching
      const variablesToAdd = contentVariables.filter(contentKey => {
        // First try exact match
        if (currentVariableKeys.includes(contentKey)) {
          return false;
        }
        
        // Try to find the variable in allVariables to see if it exists
        const foundVariable = allVariables.find(v => 
          v.key === contentKey || 
          v.key === contentKey.replace('contact.', '') ||
          v.key.replace('_', '') === contentKey.replace('_', '') ||
          v.key.toLowerCase() === contentKey.toLowerCase()
        );
        
        return foundVariable && !currentVariableKeys.includes(foundVariable.key);
      });
      
      // Find variables to remove (in usage but not in content)
      const variablesToRemove = currentUsage.filter(u => {
        if (!u.variable?.key) return false;
        
        // Enhanced matching for removal - check if the usage variable exists in content
        const shouldKeep = contentVariables.some(contentKey => 
          contentKey === u.variable!.key ||
          contentKey === `contact.${u.variable!.key}` ||
          contentKey.replace('contact.', '') === u.variable!.key ||
          contentKey.replace('_', '') === u.variable!.key.replace('_', '') ||
          contentKey.toLowerCase() === u.variable!.key.toLowerCase()
        );
        
        return !shouldKeep;
      });
      
      // Add new variables
      for (const variableKey of variablesToAdd) {
        // Enhanced variable finding
        const variable = allVariables.find(v => 
          v.key === variableKey || 
          v.key === variableKey.replace('contact.', '') ||
          v.key.replace('_', '') === variableKey.replace('_', '') ||
          v.key.toLowerCase() === variableKey.toLowerCase()
        );
        
        if (variable) {
          await addTemplateVariableUsage(templateId, variable.id);
        }
      }
      
      // Remove unused variables
      for (const usage of variablesToRemove) {
        await removeTemplateVariableUsage(templateId, usage.id);
      }
      
      // Update local variables state
      setVariables(contentVariables);
      if (onVariablesChange) {
        onVariablesChange(contentVariables);
      }
      
      return {
        added: variablesToAdd.length,
        removed: variablesToRemove.length
      };
    } catch (error) {
      console.error('Error syncing template variables:', error);
      return { added: 0, removed: 0 };
    }
  }, [templateId, extractVariablesFromContent, onVariablesChange]);










  // FIXED: Generate preview with variables replaced
  const getPreviewHTML = useCallback(() => {
    if (!htmlOutput) return '';

    let previewHTML = htmlOutput;

    // Replace all variables with their values
    if (localPreviewData && Object.keys(localPreviewData).length > 0) {
      Object.entries(localPreviewData).forEach(([key, value]) => {
        // Handle both {{contact.variableName}} and {{variableName}} formats
        const regexWithContact = new RegExp(`{{\\s*contact\\.\\s*${key}\\s*}}`, 'g');
        const regexWithoutContact = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
        previewHTML = previewHTML.replace(regexWithContact, String(value || ''));
        previewHTML = previewHTML.replace(regexWithoutContact, String(value || ''));
      });
    }

    return previewHTML;
  }, [htmlOutput, localPreviewData])

  // Export the template HTML with backgrounds and structure
  const exportTemplate = useCallback(() => {
    // Get current content
    const templateContent = editor?.getHTML() || '';

    // Create a DOM parser for proper HTML structure
    const parser = new DOMParser();

    // First check if we have a properly structured email template
    // by wrapping the current content in a basic structure
    let exportDoc = parser.parseFromString(`
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">

<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #D9D9D9;">
  <div style="width: 100%; margin: 0 auto; background-color: #D9D9D9;">
    <div style="max-width: 650px; margin: 0 auto; background-color: #FFFFFF;">
  
      <div style="padding: 40px 20px; background-color: #FFFFFF;">
        ${templateContent}
      </div>
    
    </div>
  </div>
</body>
</html>
    `, 'text/html');

    // Check if the current htmlOutput already has our structure
    // If so, use that instead of the default structure
    if (htmlOutput.includes('width: 100%; margin: 0 auto;')) {
      // The current HTML already has structure, use it entirely
      exportDoc = parser.parseFromString(htmlOutput, 'text/html');
    }

    // Replace variables with their preview values for export
    if (localPreviewData && Object.keys(localPreviewData).length > 0) {
      const bodyHTML = exportDoc.body.innerHTML;
      let updatedHTML = bodyHTML;

      Object.entries(localPreviewData).forEach(([key, value]) => {
        // Handle both {{contact.variableName}} and {{variableName}} formats
        const regexWithContact = new RegExp(`{{\\s*contact\\.\\s*${key}\\s*}}`, 'g');
        const regexWithoutContact = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
        updatedHTML = updatedHTML.replace(regexWithContact, String(value || ''));
        updatedHTML = updatedHTML.replace(regexWithoutContact, String(value || ''));
      });

      exportDoc.body.innerHTML = updatedHTML;
    }

    // Get the complete HTML
    const emailSafeHTML = exportDoc.documentElement.outerHTML;

    // Download as HTML file
    const blob = new Blob([emailSafeHTML], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `email-template-${templateId}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }, [editor, templateId, htmlOutput, localPreviewData])

  // Save template function
  const saveTemplate = useCallback(async () => {
    if (isSaving) return; // Prevent multiple simultaneous saves

    setIsSaving(true);
    try {
      const currentHtml = editor?.getHTML() || '';

      // Save to localStorage as backup
      localStorage.setItem(`email-template-${templateId}`, currentHtml);

      // Save to database if we have a valid templateId
      if (templateId && templateId !== 'default-template') {
        // Sync variables from content with database
        const syncResult = await syncTemplateVariables(currentHtml);
        
        // Refresh the variable selector to show updated variables
        if (variableSelectorRefreshRef.current) {
          await variableSelectorRefreshRef.current();
        }
        
        // Only send name if it has changed
        const body: any = {
          defaultContent: currentHtml,
          description: 'Email template content',
        };
        if (templateName && templateName !== originalTemplateName) {
          body.name = templateName;
        }
        const response = await fetch(`/api/templates/${templateId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        });

        if (!response.ok) {
          throw new Error(`Failed to save template: ${response.statusText}`);
        }

        const updatedTemplate = await response.json();
        console.log('Template saved successfully:', updatedTemplate);
        
        // Show detailed success message with sync info
        let message = 'Template saved successfully';
        if (syncResult && (syncResult.added > 0 || syncResult.removed > 0)) {
          const syncDetails = [];
          if (syncResult.added > 0) syncDetails.push(`${syncResult.added} variable(s) added`);
          if (syncResult.removed > 0) syncDetails.push(`${syncResult.removed} variable(s) removed`);
          message += ` (${syncDetails.join(', ')})`;
        }
        setToast({
          open: true,
          message: message,
          severity: 'success'
        });
        
        // Wait a bit to ensure all database operations are committed
        // and user can see the success message before any reload
        setTimeout(() => {
          // Notify parent that template was updated
          if (onTemplateUpdated) {
            onTemplateUpdated();
          }
        }, 1500); // 1.5 second delay to ensure DB commits and show success message
      } else {
        // For templates without templateId, just save to localStorage
        setToast({
          open: true,
          message: 'Template saved to local storage',
          severity: 'success'
        });
      }
    } catch (error) {
      console.error('Error saving template:', error);
      setToast({
        open: true,
        message: `Failed to save template: ${error instanceof Error ? error.message : 'Unknown error'}`,
        severity: 'error'
      });
    } finally {
      setIsSaving(false);
    }
  }, [editor, templateId, isSaving, templateName, originalTemplateName, syncTemplateVariables, onTemplateUpdated]);



  // Style rules for editor
  const editorClassNames = `
    prose max-w-none min-h-[300px] focus:outline-none p-4
  `;

  // Style override for editor content
  useEffect(() => {
    if (editor) {
      // Add custom styles for the variable nodes in the editor
      const style = document.createElement('style');
      style.innerHTML = `
        .ProseMirror .variable {
          background-color: rgba(59, 130, 246, 0.1);
          border-radius: 0.25rem;
          padding: 0.125rem 0.25rem;
          color: rgb(29, 78, 216);
          white-space: nowrap;
          /* Variables will inherit font-family and font-size from parent */
          font-family: inherit !important;
          font-size: inherit !important;
          font-weight: inherit !important;
        }
        .ProseMirror p.is-editor-empty:first-child::before {
          content: attr(data-placeholder);
          float: left;
          color: #9ca3af;
          pointer-events: none;
          height: 0;
        }
        .ProseMirror {
          min-height: 300px;
          padding: 1rem;
          border-radius: 0.375rem;
          max-width: 100% !important;
          width: 100% !important;
          overflow-x: auto;
          word-break: break-word;
          white-space: pre-wrap;
        }
        .ant-tabs-content {
          height: 100%;
        }
      `;
      document.head.appendChild(style);

      return () => {
        document.head.removeChild(style);
      };
    }
  }, [editor]);

  // Define Editor Toolbar
  const EditorToolbar = () => (
    <div className="bg-transparent mb-4 pt-2 pb-4">
      <div className="mb-2 flex flex-wrap gap-2 items-center">
        {/* Text Formatting Controls */}
        <div className="flex gap-1">
          {/* Font Family Dropdown */}
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <Select
                value={editor?.getAttributes('textStyle').fontFamily || 'Arial'}
                onValueChange={(value) => {
                  editor?.chain().focus().setMark('textStyle', { fontFamily: value }).run();
                }}
                disabled={previewMode}
              >
                <SelectTrigger className="w-[120px] h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="Arial">Arial</SelectItem>
                  <SelectItem value="Times New Roman">Times New Roman</SelectItem>
                  <SelectItem value="Verdana">Verdana</SelectItem>
                  <SelectItem value="Georgia">Georgia</SelectItem>
                  <SelectItem value="Courier New">Courier New</SelectItem>
                  <SelectItem value="Tahoma">Tahoma</SelectItem>
                  <SelectItem value="Trebuchet MS">Trebuchet MS</SelectItem>
                  <SelectItem value="Impact">Impact</SelectItem>
                </SelectContent>
              </Select>
            </Tooltip.Trigger>
            <Tooltip.Content side="bottom">Font Family</Tooltip.Content>
          </Tooltip.Root>
          {/* Font Size Dropdown */}
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <Select
                value={editor?.getAttributes('textStyle').fontSize || '16px'}
                onValueChange={(value) => {
                  editor?.chain().focus().setMark('textStyle', { fontSize: value }).run();
                }}
                disabled={previewMode}
              >
                <SelectTrigger className="w-[80px] h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="12px">12</SelectItem>
                  <SelectItem value="14px">14</SelectItem>
                  <SelectItem value="16px">16</SelectItem>
                  <SelectItem value="18px">18</SelectItem>
                  <SelectItem value="20px">20</SelectItem>
                  <SelectItem value="24px">24</SelectItem>
                  <SelectItem value="28px">28</SelectItem>
                  <SelectItem value="32px">32</SelectItem>
                </SelectContent>
              </Select>
            </Tooltip.Trigger>
            <Tooltip.Content side="bottom">Font Size</Tooltip.Content>
          </Tooltip.Root>
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <Button
                variant={editor?.isActive('bold') ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => editor?.chain().focus().toggleBold().run()}
                disabled={previewMode}
                aria-label="Bold"
              >
                <Bold className="w-4 h-4" />
              </Button>
            </Tooltip.Trigger>
            <Tooltip.Content side="bottom">Bold</Tooltip.Content>
          </Tooltip.Root>
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <Button
                variant={editor?.isActive('italic') ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => editor?.chain().focus().toggleItalic().run()}
                disabled={previewMode}
                aria-label="Italic"
              >
                <Italic className="w-4 h-4" />
              </Button>
            </Tooltip.Trigger>
            <Tooltip.Content side="bottom">Italic</Tooltip.Content>
          </Tooltip.Root>
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <Button
                variant={editor?.isActive('heading', { level: 2 }) ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
                disabled={previewMode}
                aria-label="Heading 2"
              >
                <Heading2 className="w-4 h-4" />
              </Button>
            </Tooltip.Trigger>
            <Tooltip.Content side="bottom">Heading 2</Tooltip.Content>
          </Tooltip.Root>
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <Button
                variant={editor?.isActive('heading', { level: 3 }) ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
                disabled={previewMode}
                aria-label="Heading 3"
              >
                <Heading3 className="w-4 h-4" />
              </Button>
            </Tooltip.Trigger>
            <Tooltip.Content side="bottom">Heading 3</Tooltip.Content>
          </Tooltip.Root>
        </div>
        {/* Divider */}
        <div className="w-px h-8 bg-gray-200 mx-2" />
        {/* Alignment Controls */}
        <div className="flex gap-1">
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <Button
                variant={editor?.isActive({ textAlign: 'left' }) ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => editor?.chain().focus().setTextAlign('left').run()}
                disabled={previewMode}
                aria-label="Align Left"
              >
                <AlignLeft className="w-4 h-4" />
              </Button>
            </Tooltip.Trigger>
            <Tooltip.Content side="bottom">Align Left</Tooltip.Content>
          </Tooltip.Root>
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <Button
                variant={editor?.isActive({ textAlign: 'center' }) ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => editor?.chain().focus().setTextAlign('center').run()}
                disabled={previewMode}
                aria-label="Align Center"
              >
                <AlignCenter className="w-4 h-4" />
              </Button>
            </Tooltip.Trigger>
            <Tooltip.Content side="bottom">Align Center</Tooltip.Content>
          </Tooltip.Root>
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <Button
                variant={editor?.isActive({ textAlign: 'right' }) ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => editor?.chain().focus().setTextAlign('right').run()}
                disabled={previewMode}
                aria-label="Align Right"
              >
                <AlignRight className="w-4 h-4" />
              </Button>
            </Tooltip.Trigger>
            <Tooltip.Content side="bottom">Align Right</Tooltip.Content>
          </Tooltip.Root>
        </div>
        {/* Divider */}
        <div className="w-px h-8 bg-gray-200 mx-2" />
        {/* Lists Controls */}
        <div className="flex gap-1">
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <Button
                variant={editor?.isActive('orderedList') ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                disabled={previewMode}
                aria-label="Ordered List"
              >
                <ListOrdered className="w-4 h-4" />
              </Button>
            </Tooltip.Trigger>
            <Tooltip.Content side="bottom">Ordered List</Tooltip.Content>
          </Tooltip.Root>
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <Button
                variant={editor?.isActive('bulletList') ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => editor?.chain().focus().toggleBulletList().run()}
                disabled={previewMode}
                aria-label="Bullet List"
              >
                <List className="w-4 h-4" />
              </Button>
            </Tooltip.Trigger>
            <Tooltip.Content side="bottom">Bullet List</Tooltip.Content>
          </Tooltip.Root>
        </div>
        {/* Divider */}
        <div className="w-px h-8 bg-gray-200 mx-2" />
        {/* Link & Colors */}
        <div className="flex gap-1">
          {/* Color select will be migrated in a later step */}
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <Button
                variant={editor?.isActive('link') ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => {
                  const url = window.prompt('Enter the URL:');
                  if (url) {
                    editor?.chain().focus().setLink({ href: url }).run();
                  }
                }}
                disabled={previewMode}
                aria-label="Add Link"
              >
                <LinkIcon className="w-4 h-4" />
              </Button>
            </Tooltip.Trigger>
            <Tooltip.Content side="bottom">Add Link</Tooltip.Content>
          </Tooltip.Root>
        </div>
        {/* Divider */}
        <div className="w-px h-8 bg-gray-200 mx-2" />
        {/* Preview/Mode Toggle */}
        <div className="flex gap-1 ml-auto">
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <Button
                variant={previewMode ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => setPreviewMode(!previewMode)}
                aria-label={previewMode ? 'Edit Mode' : 'Preview Mode'}
              >
                {previewMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </Button>
            </Tooltip.Trigger>
            <Tooltip.Content side="bottom">{previewMode ? 'Edit Mode' : 'Preview Mode'}</Tooltip.Content>
          </Tooltip.Root>
        </div>
        {/* Export Options Component remains as-is */}
      </div>
      {/* Second row with email-specific components remains as-is */}
      <div className="mt-2">
        <div className="flex flex-wrap gap-2 items-center">
          {/* Image Upload Component */}
          <ImageUploadComponent editor={editor} />

          {/* Email Sections Component */}
          <EmailSectionsComponent editor={editor} />

          {/* Email Table Component */}
          <EmailTableComponent editor={editor} />

          {/* Social Links Component */}
          <SocialLinksComponent editor={editor} />
        </div>
      </div>
    </div>);

  // Define tabs for the editor
  const tabItems = [
    {
      key: 'content',
      label: (
        <span>
          Content
        </span>
      ),
      children: (
        <>
          {/* Editor Toolbar */}
          <EditorToolbar />

          {/* Main Editor Area */}
          <div className="flex flex-col lg:flex-row">
            <div className="w-full lg:w-3/4 mb-4 lg:mb-0 lg:pr-4">
              <Card
                className="h-full shadow-sm"
              >
                {previewMode ? (
                  <div
                    className="p-6 min-h-[400px] prose max-w-none h-full overflow-auto"
                    dangerouslySetInnerHTML={{ __html: getPreviewHTML() }}
                  />
                ) : (
                  <EditorContent editor={editor} className={editorClassNames} />
                )}
              </Card>
            </div>

            <div className="w-full lg:w-1/4">

            </div>
          </div>
        </>
      ),
    },
    {
      key: 'preview',
      label: (
        <span>
          Preview & Layout
        </span>
      ),
      children: (
        <>
          <EmailTemplateBackgroundEditor
            currentHtml={htmlOutput || initialContent}
            templateId={templateId}
            onHtmlChange={(html) => {
              if (editor) {
                editor.commands.setContent(html);
              }
              if (onHtmlChange) {
                onHtmlChange(html);
              }
              setHtmlOutput(html);
            }}
          />
        </>
      ),
    },
  ];

  if (!isMounted) {
    return null;
  }

  // Replace Card, Tabs, Modal, Input, etc. usages with your custom components and Tailwind
  // Replace feedback (message) with a placeholder function showToast(type, msg) for now
  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({
      open: true,
      message: msg,
      severity: type
    });
  };

  // Handle toast close
  const handleToastClose = () => {
    setToast(prev => ({ ...prev, open: false }));
  };

  // Debug function to check editor content
  const debugEditorContent = useCallback(() => {
    if (!editor) return;
    
    // Find all variable nodes
    const doc = editor.state.doc;
    const variables: any[] = [];
    doc.descendants((node, pos) => {
      if (node.type.name === 'variable') {
        variables.push({
          type: node.type.name,
          attrs: node.attrs,
          pos,
          text: node.textContent
        });
      }
    });
    
  }, [editor]);

  // Add to window for manual testing
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).debugEditor = debugEditorContent;
    }
  }, [debugEditorContent]);


  return (
    <TooltipProvider>
      <div className="w-full h-full bg-slate-50 flex">
        <div className="w-full h-full p-8">
          <Tabs value={tabValue} onValueChange={setTabValue} className="w-full h-full flex flex-col">
            <TabsList className="mb-6">
              <TabsTrigger value="content">Content</TabsTrigger>
              <TabsTrigger value="preview">Preview & Layout</TabsTrigger>
            </TabsList>
            <TabsContent value="content" className="w-full h-full">
              <div className="flex flex-row w-full h-full gap-6">
                {/* Editor Area */}
                <div className="flex-[3] min-w-0 h-full bg-white rounded-2xl shadow-lg p-8 border border-gray-100 flex flex-col">
                  {/* Toolbar */}
                  <div className="mb-6 pb-3 border-b bg-gray-50 rounded-t-xl px-4 py-3 flex items-center gap-2 shadow-sm">
                    <EditorToolbar />
                    {/* Save and Export buttons */}
                    <div className="ml-auto flex gap-2">
                      <Tooltip.Root>
                        <Tooltip.Trigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={saveTemplate}
                            disabled={isSaving}
                            className="flex items-center gap-2 min-w-[80px]"
                          >
                            {isSaving ? (
                              <>
                                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                </svg>
                                Saving...
                              </>
                            ) : (
                              <>
                                <Save className="w-4 h-4" />
                                Save
                              </>
                            )}
                          </Button>
                        </Tooltip.Trigger>
                        <Tooltip.Content side="bottom">
                          {isSaving ? 'Saving template...' : 'Save Template'}
                        </Tooltip.Content>
                      </Tooltip.Root>
                      <ExportOptionsComponent
                        html={getPreviewHTML()}
                        rawTemplateHtml={htmlOutput}
                        previewData={localPreviewData}
                        templateId={templateId}
                        templateName={`Template-${templateId}`}
                      />
                    </div>
                  </div>
                  {/* Editor */}
                  <div className="bg-gray-50 rounded-b-xl p-6 flex-1 min-h-0 w-full max-w-full overflow-x-auto">
                    {previewMode ? (
                      <div
                        className="prose min-h-[300px] h-full w-full max-w-full overflow-x-auto break-words whitespace-pre-wrap"
                        dangerouslySetInnerHTML={{ __html: getPreviewHTML() }}
                      />
                    ) : (
                      <EditorContent editor={editor} className="prose min-h-[300px] focus:outline-none w-full max-w-full overflow-x-auto break-words whitespace-pre-wrap" />
                    )}
                  </div>
                </div>
                {/* Sidebar */}
                <div className="w-[380px] min-w-[380px] max-w-[420px] h-full bg-white rounded-2xl shadow-lg p-6 flex flex-col gap-4 border border-gray-100 overflow-hidden">
                  <div className="flex-1 flex flex-col">
                    <UniversalVariableSelector
                      templateId={templateId}
                      onVariablesChange={handleVariablesChange}
                      onInsertVariable={insertVariableAndAddToUsage}
                      onDataRefresh={(refreshFn) => {
                        variableSelectorRefreshRef.current = refreshFn;
                      }}
                    />
                  </div>
                </div>
              </div>
            </TabsContent>
            <TabsContent value="preview" className="w-full h-full">
              <div className="w-full h-full flex items-center justify-center">
                <EmailTemplateBackgroundEditor
                  currentHtml={htmlOutput || initialContent}
                  templateId={templateId}
                  onHtmlChange={(html) => {
                    if (editor) {
                      editor.commands.setContent(html);
                    }
                    if (onHtmlChange) {
                      onHtmlChange(html);
                    }
                    setHtmlOutput(html);
                  }}
                />
              </div>
            </TabsContent>
          </Tabs>

        </div>
      </div>

      {/* Toast Notification */}
      <Snackbar
        open={toast.open}
        autoHideDuration={6000}
        onClose={handleToastClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={handleToastClose}
          severity={toast.severity}
          sx={{ width: '100%' }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </TooltipProvider>
  )
}
export default EmailTemplateEditor