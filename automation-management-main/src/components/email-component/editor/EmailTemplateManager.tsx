"use client"
import { useState, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  getAllTemplates,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  updatePreviewData,
  templateToSimpleFormat,
  getPreviewDataObject,
  EmailTemplateWithRelations,
  addVariable,
  deleteVariable,
  TemplateVariable,
  updateVariable
} from '@/services/emailTemplateService'
import { getTemplateVariableUsage } from '@/services/universalVariableService'
import EmailTemplateEditor from '@/components/email-component/editor/EmailTemplateEditor'
import AddVariableComponent from '@/components/email-component/editor/variables/AddVariableComponent'
// Material UI imports
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import CircularProgress from '@mui/material/CircularProgress';
import type { SelectChangeEvent } from '@mui/material/Select';
import {
  PlusOutlined,
  EyeOutlined,
  SaveOutlined,
  DeleteOutlined,
  InfoCircleOutlined,
  LoadingOutlined
} from '@ant-design/icons'
import { Header } from 'antd/es/layout/layout'
import ExportOptionsComponent from '@/components/email-component/editor/sections/export/ExportOptionsComponent';
import {
  exportRawTemplate,
  exportTemplateWithData,
  exportVariableSchema
} from '@/services/exportService';
import LoaderComponent from '../LoaderComponent'
import { VariableTypeEnum } from '@/types/email-templates'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  DialogClose
} from '@/components/ui/dialog';
import TextField from '@mui/material/TextField';
import Snackbar from '@mui/material/Snackbar';
import MuiAlert from '@mui/material/Alert';
import { Card, CardHeader, CardContent, CardFooter, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';


interface EmailTemplateManagerProps {
  onSelectTemplate?: (template: EmailTemplateWithRelations, html: string) => void;
}

const EmailTemplateManager: React.FC<EmailTemplateManagerProps> = ({
  onSelectTemplate
}) => {
  const router = useRouter()
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplateWithRelations | null>(null)
  const [templateList, setTemplateList] = useState<EmailTemplateWithRelations[]>([])
  const [newTemplateDialogOpen, setNewTemplateDialogOpen] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState<string>('');
  const [newTemplateDesc, setNewTemplateDesc] = useState<string>('');
  const [currentHtml, setCurrentHtml] = useState<string>('')
  const [previewData, setPreviewData] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState<boolean>(true)
  const [saveLoading, setSaveLoading] = useState<boolean>(false)
  const [createLoading, setCreateLoading] = useState<boolean>(false)
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState<boolean>(false)
  const [forceEditorKey, setForceEditorKey] = useState<string>('editor-1') // Used to force re-render
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [renameTemplateName, setRenameTemplateName] = useState('');
  const [templateToRename, setTemplateToRename] = useState<EmailTemplateWithRelations | null>(null);
  const [duplicateDialogOpen, setDuplicateDialogOpen] = useState(false);
  const [duplicateTemplateName, setDuplicateTemplateName] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState<EmailTemplateWithRelations | null>(null);
  const [snackbar, setSnackbar] = useState<{ open: boolean, message: string, severity: 'success' | 'error' }>({ open: false, message: '', severity: 'success' });
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [editorHtml, setEditorHtml] = useState<string>('');

  // Load templates from API
  useEffect(() => {
    loadTemplates();
  }, [])

  const loadTemplates = async () => {
    try {
      setLoading(true);
      const templates = await getAllTemplates();
      
      // Load variable usage for each template
      const templatesWithVariables = await Promise.all(
        templates.map(async (template) => {
          try {
            const variableUsage = await getTemplateVariableUsage(template.id);
            const variableKeys = variableUsage.map(u => u.variable?.key || '').filter(Boolean);
            return {
              ...template,
              variables: variableKeys.map(key => ({
                id: key,
                key,
                name: key,
                type: 'TEXT' as any,
                required: false,
                emailTemplateId: template.id,
                createdAt: new Date(),
                updatedAt: new Date()
              }))
            };
          } catch (error) {
            console.error(`Error loading variables for template ${template.id}:`, error);
            return template;
          }
        })
      );
      
      setTemplateList(templatesWithVariables);

      // Select first template if none selected
      if (templatesWithVariables.length > 0 && !selectedTemplate) {
        const firstTemplate = templatesWithVariables[0];
        setSelectedTemplate(firstTemplate);
        setCurrentHtml(firstTemplate.defaultContent);
        setPreviewData(getPreviewDataObject(firstTemplate));

        if (onSelectTemplate) {
          onSelectTemplate(firstTemplate, firstTemplate.defaultContent);
        }
      }

      setLoading(false);
    } catch (error) {
      console.error('Error loading templates:', error);
      setLoading(false);
    }
  };

  // Handle HTML changes
  const handleHtmlChange = (html: string) => {
    setCurrentHtml(html);

    if (selectedTemplate && onSelectTemplate) {
      onSelectTemplate(selectedTemplate, html);
    }
  }

  // Save current template
  const saveCurrentTemplate = async () => {
    if (!selectedTemplate) return;

    try {
      setSaveLoading(true);

      // Update the template content
      await updateTemplate(selectedTemplate.id, {
        defaultContent: currentHtml
      });

      // Update the preview data if it has changed
      await updatePreviewData(selectedTemplate.id, previewData);

      setLoading(false);
    } catch (error) {
      console.error('Error saving template:', error);
      setLoading(false);
    }
  };

  // New Template Dialog handlers
  const openNewTemplateDialog = () => {
    setNewTemplateDialogOpen(true);
    setNewTemplateName('');
    setNewTemplateDesc('');
  };
  const closeNewTemplateDialog = () => setNewTemplateDialogOpen(false);

  const handleCreateNewTemplate = async () => {
    if (!newTemplateName.trim()) {
      setSnackbar({ open: true, message: 'Template name is required', severity: 'error' });
      return;
    }
    setCreateLoading(true);
    try {
      const newTemplate = await createTemplate({
        name: newTemplateName,
        description: newTemplateDesc,
        defaultContent: '<p>Start creating your template here...</p>',
        variables: [],
        previewData: {}
      });
      setTemplateList(prev => [...prev, newTemplate]);
      setSelectedTemplate(newTemplate);
      setCurrentHtml(newTemplate.defaultContent);
      setPreviewData(getPreviewDataObject(newTemplate));
      setForceEditorKey(`editor-${Date.now()}`);
      setNewTemplateDialogOpen(false);
      setSnackbar({ open: true, message: 'Template created successfully', severity: 'success' });
    } catch (error) {
      setSnackbar({ open: true, message: 'Failed to create template', severity: 'error' });
    }
    setCreateLoading(false);
  };

  // Handle template selection change
  const handleTemplateChange = async (templateId: string) => {
    const selected = templateList.find(t => t.id === templateId);

    if (selected) {
      setSelectedTemplate(selected);
      setCurrentHtml(selected.defaultContent);
      setPreviewData(getPreviewDataObject(selected));

      if (onSelectTemplate) {
        onSelectTemplate(selected, selected.defaultContent);
      }
    }
  };

  // Delete Template Dialog handlers
  const openDeleteDialog = (template: EmailTemplateWithRelations) => {
    setTemplateToDelete(template);
    setDeleteDialogOpen(true);
  };
  const closeDeleteDialog = () => setDeleteDialogOpen(false);

  const handleDeleteTemplate = async () => {
    if (!templateToDelete) return;

    try {
      // Use the API to delete the template
      await deleteTemplate(templateToDelete.id);

      // Remove from local state
      setTemplateList(prev => prev.filter(t => t.id !== templateToDelete.id));

      // If the deleted template was selected, select the first remaining template
      if (selectedTemplate?.id === templateToDelete.id) {
        const remainingTemplates = templateList.filter(t => t.id !== templateToDelete.id);
        if (remainingTemplates.length > 0) {
          const firstTemplate = remainingTemplates[0];
          setSelectedTemplate(firstTemplate);
          setCurrentHtml(firstTemplate.defaultContent);
          setPreviewData(getPreviewDataObject(firstTemplate));
          if (onSelectTemplate) {
            onSelectTemplate(firstTemplate, firstTemplate.defaultContent);
          }
        } else {
          setSelectedTemplate(null);
          setCurrentHtml('');
        }
      }

      setSnackbar({ open: true, message: 'Template deleted successfully', severity: 'success' });
      closeDeleteDialog();
    } catch (error) {
      console.error('Error deleting template:', error);
      setSnackbar({ open: true, message: 'Failed to delete template', severity: 'error' });
    }
  };

  // Preview the current template
  const previewCurrentTemplate = () => {
    if (!selectedTemplate) return;

    // Store current template in localStorage for the preview page
    localStorage.setItem('preview-template-id', selectedTemplate.id);
    localStorage.setItem('preview-template-html', currentHtml);
    localStorage.setItem('preview-template-data', JSON.stringify(previewData));
    localStorage.setItem('preview-template-name', selectedTemplate.name);

    // Navigate to preview page
    router.push('/email-preview');
  };

  // Handle adding a new variable
  const handleAddVariable = async (variableName: string) => {
    if (!selectedTemplate) return;

    try {
      // First check if variable already exists
      if (selectedTemplate.variables.some(v => v.key === variableName)) {
        setSnackbar({ open: true, message: `Variable ${variableName} already exists`, severity: 'error' });
        return;
      }

      // Format the display name from the key
      const displayName = variableName.charAt(0).toUpperCase() +
        variableName.slice(1).replace(/([A-Z])/g, ' $1').trim();

      // Add the variable through the API
      const newVariable = await addVariable(selectedTemplate.id, {
        key: variableName,
        name: displayName,
        type: VariableTypeEnum.TEXT,
        required: false
      });

      // Update local state
      setSelectedTemplate(prev => {
        if (!prev) return prev;

        return {
          ...prev,
          variables: [...prev.variables, newVariable]
        };
      });

      // Update preview data with an empty value for the new variable
      const updatedPreviewData = { ...previewData, [variableName]: '' };
      setPreviewData(updatedPreviewData);

      // Update preview data in the database
      await updatePreviewData(selectedTemplate.id, updatedPreviewData);

      setSnackbar({ open: true, message: `Variable {{.${variableName}}} added successfully`, severity: 'success' });
    } catch (error) {
      console.error('Error adding variable:', error);
      setSnackbar({ open: true, message: 'Failed to add variable', severity: 'error' });
    }
  };

  // Handle variable deletion
  const handleDeleteVariable = async (variableName: string) => {
    if (!selectedTemplate) return;

    try {
      // Find the variable to delete
      const variableToDelete = selectedTemplate.variables.find(v => v.key === variableName);

      if (!variableToDelete) {
        setSnackbar({ open: true, message: `Variable ${variableName} not found`, severity: 'error' });
        return;
      }

      // Delete the variable from the database
      await deleteVariable(selectedTemplate.id, variableToDelete.id);

      // Update local state
      setSelectedTemplate(prev => {
        if (!prev) return prev;

        return {
          ...prev,
          variables: prev.variables.filter(v => v.key !== variableName)
        };
      });

      // Update preview data by removing the variable
      const updatedPreviewData = { ...previewData };
      delete updatedPreviewData[variableName];
      setPreviewData(updatedPreviewData);

      // Update preview data in the database
      await updatePreviewData(selectedTemplate.id, updatedPreviewData);

      setSnackbar({ open: true, message: `Variable ${variableName} deleted successfully`, severity: 'success' });
    } catch (error) {
      console.error('Error deleting variable:', error);
      setSnackbar({ open: true, message: 'Failed to delete variable', severity: 'error' });
    }
  };

  // Handle variable update
  const handleUpdateVariable = async (variableId: string, updates: Partial<TemplateVariable>) => {
    if (!selectedTemplate) return;

    try {
      // Update the variable in the database
      const updatedVariable = await updateVariable(selectedTemplate.id, variableId, updates);

      // Update local state
      setSelectedTemplate(prev => {
        if (!prev) return prev;

        return {
          ...prev,
          variables: prev.variables.map(v => v.id === variableId ? updatedVariable : v)
        };
      });

      setSnackbar({ open: true, message: 'Variable updated successfully', severity: 'success' });
    } catch (error) {
      console.error('Error updating variable:', error);
      setSnackbar({ open: true, message: 'Failed to update variable', severity: 'error' });
    }
  };

  // Get variables for the selected template
  const getVariableKeys = useMemo(() => {
    if (!selectedTemplate) return [];
    return selectedTemplate.variables.map(v => v.key);
  }, [selectedTemplate]);

  // Calculate whether the template can be deleted
  const canDeleteTemplate = selectedTemplate && !selectedTemplate.isSystem;

  // Rename Template Dialog handlers
  const openRenameDialog = (template: EmailTemplateWithRelations) => {
    setTemplateToRename(template);
    setRenameTemplateName(template.name);
    setRenameDialogOpen(true);
  };
  const closeRenameDialog = () => setRenameDialogOpen(false);

  const handleRenameTemplate = async () => {
    if (!templateToRename || !renameTemplateName.trim()) {
      setSnackbar({ open: true, message: 'Template name is required', severity: 'error' });
      return;
    }

    try {
      // Use the API to update the template
      const updatedTemplate = await updateTemplate(templateToRename.id, {
        name: renameTemplateName,
        description: templateToRename.description,
        defaultContent: templateToRename.defaultContent
      });

      // Update local state
      setTemplateList(prev => prev.map(t =>
        t.id === templateToRename.id ? updatedTemplate : t
      ));

      // Update selected template if it was the renamed one
      if (selectedTemplate?.id === templateToRename.id) {
        setSelectedTemplate(updatedTemplate);
      }

      setSnackbar({ open: true, message: 'Template renamed successfully', severity: 'success' });
      closeRenameDialog();
    } catch (error) {
      console.error('Error renaming template:', error);
      setSnackbar({ open: true, message: 'Failed to rename template', severity: 'error' });
    }
  };

  // Duplicate Template Dialog handlers
  const openDuplicateDialog = (template: EmailTemplateWithRelations) => {
    setDuplicateTemplateName(template.name + ' Copy');
    setDuplicateDialogOpen(true);
  };
  const closeDuplicateDialog = () => setDuplicateDialogOpen(false);

  const handleDuplicateTemplate = async () => {
    if (!duplicateTemplateName.trim() || !selectedTemplate) {
      setSnackbar({ open: true, message: 'Template name is required', severity: 'error' });
      return;
    }

    try {
      // Use the API to create a new template with the same content
      const description = selectedTemplate.description
        ? selectedTemplate.description + ' (Copy)'
        : null;

      // Transform variables to the format expected by the API
      const variablesForAPI = (selectedTemplate.variables || []).map(variable => ({
        key: variable.key,
        name: variable.name,
        type: variable.type,
        defaultValue: variable.defaultValue,
        description: variable.description,
        required: variable.required
      }));

      console.log('Selected template:', selectedTemplate);
      console.log('Selected template defaultContent:', selectedTemplate.defaultContent);

      const templateData = {
        name: duplicateTemplateName,
        description,
        defaultContent: selectedTemplate.defaultContent || '<p>Start creating your template here...</p>',
        variables: variablesForAPI,
        previewData: getPreviewDataObject(selectedTemplate)
      };

      console.log('Creating template with data:', templateData);

      const newTemplate = await createTemplate(templateData);

      // Add to local state
      setTemplateList(prev => [...prev, newTemplate]);

      // Select the new template
      setSelectedTemplate(newTemplate);
      setCurrentHtml(newTemplate.defaultContent);
      setPreviewData(getPreviewDataObject(newTemplate));

      if (onSelectTemplate) {
        onSelectTemplate(newTemplate, newTemplate.defaultContent);
      }

      setSnackbar({ open: true, message: 'Template duplicated successfully', severity: 'success' });
      closeDuplicateDialog();
    } catch (error) {
      console.error('Error duplicating template:', error);
      setSnackbar({ open: true, message: 'Failed to duplicate template', severity: 'error' });
    }
  };

  // Card refs for scrolling
  const cardRefs = useRef<{ [id: string]: HTMLDivElement | null }>({});

  useEffect(() => {
    if (editingTemplateId && cardRefs.current[editingTemplateId]) {
      cardRefs.current[editingTemplateId]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [editingTemplateId]);

  if (loading) {
    return <LoaderComponent />;
  }

  return (
    <div className="max-w-full mx-auto mt-8 p-4 bg-transparent">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Email Templates</h2>
        <Button className="bg-blue-600 text-white hover:bg-blue-700" onClick={openNewTemplateDialog}>
          + Create New Template
        </Button>
      </div>
      {loading ? (
        <div className="flex justify-center items-center min-h-[200px]">
          <CircularProgress size={48} />
        </div>
      ) : (
        <div className="grid gap-6">
          {templateList.map((template) => (
            <div
              ref={el => { cardRefs.current[template.id] = el; }}
              key={template.id}
              className="w-full"
            >
              <Card className="w-full">
                <CardHeader>
                  <CardTitle>{template.name}</CardTitle>
                  <CardDescription>{template.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center text-sm text-muted-foreground">
                    {template.variables && template.variables.length
                      ? template.variables.map((v) => v.key).join(", ")
                      : "No variables"}
                  </div>
                </CardContent>
                <CardFooter className="flex justify-end space-x-2">
                  <Button variant="outline" size="sm" onClick={() => {
                    setEditingTemplateId(template.id);
                    setEditorHtml(template.defaultContent);
                  }}>
                    {editingTemplateId === template.id ? 'Editing...' : 'Edit'}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => openRenameDialog(template)}>
                    Rename
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => openDuplicateDialog(template)}>
                    Duplicate
                  </Button>
                  <Button size="sm" className="bg-red-600 text-white hover:bg-red-700 border-none" onClick={() => openDeleteDialog(template)}>
                    Delete
                  </Button>
                </CardFooter>
                {editingTemplateId === template.id && (
                  <div className="mt-6 border-t pt-6">
                    <EmailTemplateEditor
                      initialContent={editorHtml}
                      templateId={template.id}
                      availableVariables={template.variables.map(v => v.key)}
                      previewData={previewData}
                      onHtmlChange={setEditorHtml}
                    />
                    <div className="flex justify-end mt-4">
                      <Button variant="outline" onClick={() => setEditingTemplateId(null)}>
                        Close
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          ))}
        </div>
      )}
      {/* New Template Dialog */}
      <Dialog open={newTemplateDialogOpen} onOpenChange={setNewTemplateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Template</DialogTitle>
            <DialogDescription>Fill in the details for your new template.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <input
              autoFocus
              className="w-full border rounded px-3 py-2"
              placeholder="Template Name"
              type="text"
              value={newTemplateName}
              onChange={e => setNewTemplateName(e.target.value)}
              required
            />
            <input
              className="w-full border rounded px-3 py-2"
              placeholder="Description"
              type="text"
              value={newTemplateDesc}
              onChange={e => setNewTemplateDesc(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button onClick={closeNewTemplateDialog} variant="outline">Cancel</Button>
            <Button onClick={handleCreateNewTemplate} variant="default" disabled={createLoading || !newTemplateName.trim()}>
              {createLoading ? 'Creating...' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Rename Template Dialog */}
      <Dialog open={renameDialogOpen} onOpenChange={setRenameDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Template</DialogTitle>
            <DialogDescription>Change the name of your template.</DialogDescription>
          </DialogHeader>
          <input
            autoFocus
            className="w-full border rounded px-3 py-2 mb-4"
            placeholder="Template Name"
            type="text"
            value={renameTemplateName}
            onChange={e => setRenameTemplateName(e.target.value)}
            required
          />
          <DialogFooter>
            <Button onClick={closeRenameDialog} variant="outline">Cancel</Button>
            <Button onClick={handleRenameTemplate} variant="default" disabled={!renameTemplateName.trim()}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Duplicate Template Dialog */}
      <Dialog open={duplicateDialogOpen} onOpenChange={setDuplicateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Duplicate Template</DialogTitle>
            <DialogDescription>Enter a name for the duplicated template.</DialogDescription>
          </DialogHeader>
          <input
            autoFocus
            className="w-full border rounded px-3 py-2 mb-4"
            placeholder="New Template Name"
            type="text"
            value={duplicateTemplateName}
            onChange={e => setDuplicateTemplateName(e.target.value)}
            required
          />
          <DialogFooter>
            <Button onClick={closeDuplicateDialog} variant="outline">Cancel</Button>
            <Button onClick={handleDuplicateTemplate} variant="default" disabled={!duplicateTemplateName.trim()}>Duplicate</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Delete Template Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Template</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the template "{templateToDelete?.name}"?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={closeDeleteDialog} variant="outline">Cancel</Button>
            <Button onClick={handleDeleteTemplate} variant="destructive">Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Snackbar for feedback */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <MuiAlert severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </MuiAlert>
      </Snackbar>
    </div>
  )
}

export default EmailTemplateManager