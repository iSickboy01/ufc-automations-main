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
import type { PreviewData, TemplateVariable } from '@/types/email-templates'
import {
  getVariablesByTemplateId,
  addVariable,
  updateVariable,
  deleteVariable,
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
import VariableTabs from './variables/VariableTabsComponent'
import AddVariableComponent from './variables/AddVariableComponent'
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
          const match = text.match(/\{\{contact\.(\w+)\}\}/);
          if (match) {
            return { name: match[1] };
          }
          return false;
        },
      },
    ]
  },

  renderHTML({ node }) {
    return [
      'span',
      {
        'data-type': 'variable',
        'data-name': node.attrs.name, // <-- this is critical!
        class: 'variable bg-blue-100 text-blue-700 px-1 py-0.5 rounded',
      },
      `{{contact.${node.attrs.name}}}`,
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
  onAddVariable?: (variableName: string) => Promise<void>;
  onDeleteVariable?: (variableName: string) => Promise<void>;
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
  onAddVariable,
  onDeleteVariable,
}) => {
  const [isMounted, setIsMounted] = useState<boolean>(false)
  const [htmlOutput, setHtmlOutput] = useState<string>('')
  const [previewMode, setPreviewMode] = useState<boolean>(false)
  const [localPreviewData, setLocalPreviewData] = useState<PreviewData>(previewData)
  const [variables, setVariables] = useState<string[]>(availableVariables)
  const [isEditModalVisible, setIsEditModalVisible] = useState<boolean>(false)
  const [editingVariable, setEditingVariable] = useState<string>('')
  const [newVariableName, setNewVariableName] = useState<string>('')
  const [tabValue, setTabValue] = useState('content');

  // Toast notification state
  const [toast, setToast] = useState<{ open: boolean, message: string, severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success'
  });

  // Save loading state
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const [variablesLoading, setVariablesLoading] = useState<boolean>(false);
  const [templateVariables, setTemplateVariables] = useState<TemplateVariable[]>([]);
  const lastFetchedTemplateId = useRef<string | null>(null);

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
        const variableRegex = /{{contact\.([^}]+)}}/g;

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
                const variableMatch = matches[i].match(/{{contact\.([^}]+)}}/);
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

  // Load template variables from database if templateId is provided
  useEffect(() => {
    if (templateId && templateId !== 'default-template' && lastFetchedTemplateId.current !== templateId) {
      console.log('Fetching variables for template:', templateId);
      setVariablesLoading(true);
      getVariablesByTemplateId(templateId)
        .then(variables => {
          console.log('Fetched variables:', variables);
          setTemplateVariables(variables.map(variable => ({
            ...variable,
            type: variable.type.toLowerCase() as TemplateVariable['type'],
          })));
          setVariables(variables.map(v => v.key));
          setVariablesLoading(false);
          lastFetchedTemplateId.current = templateId;
        })
        .catch(error => {
          console.error('Error loading template variables:', error);
          setVariablesLoading(false);
        });
    } else if (!templateId || templateId === 'default-template') {
      console.log('Using default availableVariables:', availableVariables);
      setVariables(availableVariables);
    }
  }, [templateId]);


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

  // Add a new variable
  const handleAddVariable = async (variableName: string) => {
    console.log('handleAddVariable called with:', variableName);

    // Check if variable already exists
    if (variables.includes(variableName)) {
      console.log('Variable already exists:', variableName);
      return;
    }

    // If parent provides onAddVariable, use it
    if (onAddVariable) {
      console.log('Using parent onAddVariable handler');
      await onAddVariable(variableName);
      return;
    }

    console.log('Using local handleAddVariable logic');
    // Fallback to local handling if no parent handler
    // If templateId is provided, the variable should already be saved to database by AddVariableComponent
    // We just need to refresh the variables from the database to ensure consistency
    if (templateId && templateId !== 'default-template') {
      try {
        setVariablesLoading(true);
        const freshVariables = await getVariablesByTemplateId(templateId);
        setTemplateVariables(freshVariables.map(variable => ({
          ...variable,
          type: variable.type.toLowerCase() as TemplateVariable['type'],
        })));
        setVariables(freshVariables.map(v => v.key));
        setVariablesLoading(false);
      } catch (error) {
        console.error('Error refreshing variables after adding new variable:', error);
        showToast('error', 'Failed to refresh variables');
        setVariablesLoading(false);
      }
    } else {
      // For templates without templateId, just update local state
      const updatedVariables = [...variables, variableName];
      setVariables(updatedVariables);
    }

    // Update parent component if needed
    if (onVariablesChange) {
      onVariablesChange(variables);
    }

    // Add to preview data
    const updatedPreviewData = {
      ...localPreviewData,
      [variableName]: ''
    };

    setLocalPreviewData(updatedPreviewData);

    // If templateId is provided, save preview data to database
    if (templateId && templateId !== 'default-template') {
      try {
        await updatePreviewData(templateId, updatedPreviewData);
      } catch (error) {
        console.error('Error updating preview data:', error);
        showToast('error', 'Failed to update preview data');
      }
    }
  };

  // Function to refresh variables from database
  const refreshVariables = async () => {
    if (templateId && templateId !== 'default-template') {
      try {
        setVariablesLoading(true);
        const freshVariables = await getVariablesByTemplateId(templateId);
        setTemplateVariables(freshVariables.map(variable => ({
          ...variable,
          type: variable.type.toLowerCase() as TemplateVariable['type'],
        })));
        setVariables(freshVariables.map(v => v.key));
        setVariablesLoading(false);
        console.log('Variables refreshed from database:', freshVariables.map(v => v.key));
      } catch (error) {
        console.error('Error refreshing variables:', error);
        showToast('error', 'Failed to refresh variables');
        setVariablesLoading(false);
      }
    }
  };

  // Show edit modal for a variable
  const showEditModal = (variable: string) => {
    setEditingVariable(variable);
    setNewVariableName(variable);
    setIsEditModalVisible(true);
  };

  // Handle variable rename in the database
  const handleRenameVariable = async () => {
    if (!newVariableName || newVariableName === editingVariable) {
      setIsEditModalVisible(false);
      return;
    }

    // Check if new name already exists
    if (variables.includes(newVariableName)) {
      showToast('error', `Variable ${newVariableName} already exists`);
      return;
    }

    // Update the HTML content to replace all instances of the old variable with the new one
    if (editor) {
      const oldPattern = new RegExp(`{{\.${editingVariable}}}`, 'g');
      const newReplacement = `{{.${newVariableName}}}`;

      // Get current HTML and replace variable references
      const currentHtml = editor.getHTML();
      const updatedHtml = currentHtml.replace(oldPattern, newReplacement);

      // Update editor content
      editor.commands.setContent(updatedHtml);
    }

    // If we have a templateId, update the variable in the database
    if (templateId && templateId !== 'default-template') {
      try {
        // Find the variable in templateVariables
        const variableToUpdate = templateVariables.find(v => v.key === editingVariable);

        if (variableToUpdate) {
          await updateVariable(templateId, variableToUpdate.id, {
            key: newVariableName,
            name: newVariableName.charAt(0).toUpperCase() + newVariableName.slice(1).replace(/([A-Z])/g, ' $1').trim()
          });

          // Update local templateVariables state
          setTemplateVariables(prev =>
            prev.map(v => v.key === editingVariable
              ? { ...v, key: newVariableName, name: newVariableName.charAt(0).toUpperCase() + newVariableName.slice(1).replace(/([A-Z])/g, ' $1').trim() }
              : v
            )
          );
        }
      } catch (error) {
        console.error('Error updating variable in database:', error);
        showToast('error', 'Failed to update variable in database');
        setIsEditModalVisible(false);
        return;
      }
    }

    // Update variables list
    const updatedVariables = variables.map(v => v === editingVariable ? newVariableName : v);
    setVariables(updatedVariables);

    // Update parent component if needed
    if (onVariablesChange) {
      onVariablesChange(updatedVariables);
    }

    // Update preview data
    const updatedPreviewData = { ...localPreviewData };
    if (editingVariable in updatedPreviewData) {
      updatedPreviewData[newVariableName] = updatedPreviewData[editingVariable];
      delete updatedPreviewData[editingVariable];
      setLocalPreviewData(updatedPreviewData);

      // If templateId is provided, save preview data to database
      if (templateId && templateId !== 'default-template') {
        try {
          await updatePreviewData(templateId, updatedPreviewData);
        } catch (error) {
          console.error('Error updating preview data:', error);
          showToast('error', 'Failed to update preview data');
        }
      }
    }

    setIsEditModalVisible(false);
    showToast('success', `Variable renamed from ${editingVariable} to ${newVariableName}`);
  };
  // Handle variable deletion
  const handleDeleteVariable = async (variableName: string) => {
    // If parent provides onDeleteVariable, use it
    if (onDeleteVariable) {
      await onDeleteVariable(variableName);
      return;
    }

    // If we have a templateId, delete the variable from the database
    if (templateId && templateId !== 'default-template') {
      try {
        // Find the variable in templateVariables
        const variableToDelete = templateVariables.find(v => v.key === variableName);

        if (variableToDelete) {
          await deleteVariable(templateId, variableToDelete.id);

          // Update local templateVariables state
          setTemplateVariables(prev => prev.filter(v => v.key !== variableName));
        }
      } catch (error) {
        console.error('Error deleting variable from database:', error);
        showToast('error', 'Failed to delete variable from database');
        return;
      }
    }

    // Update variables list
    const updatedVariables = variables.filter(v => v !== variableName);
    setVariables(updatedVariables);

    // Update parent component if needed
    if (onVariablesChange) {
      onVariablesChange(updatedVariables);
    }

    // Update preview data
    const updatedPreviewData = { ...localPreviewData };
    delete updatedPreviewData[variableName];
    setLocalPreviewData(updatedPreviewData);

    // If templateId is provided, save preview data to database
    if (templateId && templateId !== 'default-template') {
      try {
        await updatePreviewData(templateId, updatedPreviewData);
      } catch (error) {
        console.error('Error updating preview data:', error);
        showToast('error', 'Failed to update preview data');
      }
    }

    showToast('success', `Variable ${variableName} deleted successfully`);
  };

  // FIXED: Generate preview with variables replaced
  const getPreviewHTML = useCallback(() => {
    if (!htmlOutput) return '';

    let previewHTML = htmlOutput;

    // Replace all variables with their values
    if (localPreviewData && Object.keys(localPreviewData).length > 0) {
      Object.entries(localPreviewData).forEach(([key, value]) => {
        // More robust regex pattern that properly escapes the dot
        const regex = new RegExp(`{{\\s*\\.\\s*${key}\\s*}}`, 'g');
        previewHTML = previewHTML.replace(regex, String(value || ''));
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
        const regex = new RegExp(`{{\\s*\\.\\s*${key}\\s*}}`, 'g');
        updatedHTML = updatedHTML.replace(regex, String(value || ''));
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
        showToast('success', 'Template saved successfully to database');
      } else {
        // For templates without templateId, just save to localStorage
        showToast('success', 'Template saved to local storage');
      }
    } catch (error) {
      console.error('Error saving template:', error);
      showToast('error', `Failed to save template: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSaving(false);
    }
  }, [editor, templateId, isSaving, templateName, originalTemplateName]);

  // Format a variable key to follow conventions
  const formatVariableKey = (input: string) => {
    return input
      .trim()
      .replace(/\s+/g, '')      // Remove spaces
      .replace(/[^a-zA-Z0-9]/g, '') // Remove special characters
      .replace(/^[0-9]/, '')     // Ensure doesn't start with a number
      .replace(/^\w/, c => c.toLowerCase()); // Start with lowercase
  };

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
              <Card className="h-full shadow-sm">
                {/* Variable Management Section */}
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-semibold">Email Variables</span>
                    <AddVariableComponent
                      existingVariables={variables}
                      onAddVariable={handleAddVariable}
                      onVariableAdded={refreshVariables}
                      templateId={templateId}
                      templateVariables={templateVariables}
                      onVariableUpdated={refreshVariables}
                      onVariableDeleted={refreshVariables}
                    />
                  </div>
                  {variablesLoading && <div className="text-center my-2"><svg className="animate-spin h-5 w-5 text-blue-500 mx-auto" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" /></svg></div>}
                  <div className="flex flex-wrap gap-2 max-h-[150px] overflow-auto border p-2 rounded-md">
                    {variables.map((variable) => (
                      <Button
                        key={variable}
                        variant="ghost"
                        size="sm"
                        className="flex items-center bg-blue-50 text-blue-700 rounded hover:bg-blue-100 mb-1"
                        onClick={() => insertVariable(variable)}
                        disabled={previewMode}
                      >
                        <span className="mr-1">{`{{.${variable}}}`}</span>
                        <span
                          className="ml-1 text-xs text-blue-700 hover:text-blue-900 cursor-pointer"
                          onClick={e => {
                            e.stopPropagation();
                            showEditModal(variable);
                          }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              e.stopPropagation();
                              showEditModal(variable);
                            }
                          }}
                          aria-label="Edit variable name"
                        >
                          ✎
                        </span>
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="my-4 border-t" />
                <VariableTabs
                  availableVariables={variables}
                  insertVariable={insertVariable}
                  previewMode={previewMode}
                  localPreviewData={localPreviewData}
                  setLocalPreviewData={setLocalPreviewData}
                  onVariableDeleted={refreshVariables}
                />
              </Card>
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
                      onVariablesChange={(newVariables) => {
                        setVariables(newVariables);
                        if (onVariablesChange) {
                          onVariablesChange(newVariables);
                        }
                      }}
                    />
                    <div className="my-2 border-t" />
                    <div className="flex-1 overflow-hidden">
                      <VariableTabs
                        availableVariables={variables}
                        insertVariable={insertVariable}
                        previewMode={previewMode}
                        localPreviewData={localPreviewData}
                        setLocalPreviewData={setLocalPreviewData}
                        onVariableDeleted={refreshVariables}
                      />
                    </div>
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
          {/* Edit Variable Dialog */}
          <Dialog open={isEditModalVisible} onOpenChange={setIsEditModalVisible}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit Variable</DialogTitle>
                <DialogDescription>Changing this will update all occurrences in the template</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <label className="block text-sm font-medium">Variable Name</label>
                <Input
                  value={newVariableName || ''}
                  onChange={e => setNewVariableName(formatVariableKey(e.target.value))}
                  placeholder="e.g. firstName, companyName"
                />
                <div className="bg-gray-50 p-2 rounded">
                  <span className="text-xs text-gray-500">Current: <code className="bg-blue-50 text-blue-700 px-1">{`{{contact.${editingVariable}}}`}</code></span><br />
                  <span className="text-xs text-gray-500">New: <code className="bg-blue-50 text-blue-700 px-1">{`{{contact.${newVariableName}}}`}</code></span>
                </div>
              </div>
              <DialogFooter>
                <Button variant="secondary" onClick={() => setIsEditModalVisible(false)}>Cancel</Button>
                <Button variant="default" onClick={handleRenameVariable}>Update</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Toast Notification */}
      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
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