"use client"
import { useState } from 'react'
import EmailTemplateEditor from '@/components/email-component/editor/EmailTemplateEditor'
import EmailPreview from '@/components/email-component/pages/email-preview/EmailPreview'
import { defaultTemplates, defaultPreviewData, PreviewData } from '@/types/email-templates'
// import { Tabs } from 'antd'
// import EmailTemplateTabs from './EmailTemplateTabs'

// Material UI imports
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import type { SelectChangeEvent } from '@mui/material/Select';
import { TooltipProvider } from '@radix-ui/react-tooltip';

export default function EditorPage() {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(defaultTemplates[0].id)
  const [currentHtml, setCurrentHtml] = useState<string>(defaultTemplates[0].defaultContent)
  const [previewData, setPreviewData] = useState<PreviewData>(defaultPreviewData)
  const [activeTab, setActiveTab] = useState<number>(0)

  // Dialog and feedback state
  const [newDialogOpen, setNewDialogOpen] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [newTemplateDesc, setNewTemplateDesc] = useState('');
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [renameTemplateName, setRenameTemplateName] = useState('');
  const [duplicateDialogOpen, setDuplicateDialogOpen] = useState(false);
  const [duplicateTemplateName, setDuplicateTemplateName] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean, message: string, severity: 'success' | 'error' }>({ open: false, message: '', severity: 'success' });
  const [templateList, setTemplateList] = useState(defaultTemplates);

  // Find the selected template
  const selectedTemplate = templateList.find(t => t.id === selectedTemplateId) || templateList[0]

  const handleHtmlChange = (html: string) => {
    setCurrentHtml(html)
  }

  const handleUpdatePreviewData = (data: PreviewData) => {
    setPreviewData(data)
  }

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  // New Template Dialog handlers
  const openNewDialog = () => {
    setNewDialogOpen(true);
    setNewTemplateName('');
    setNewTemplateDesc('');
  };
  const closeNewDialog = () => setNewDialogOpen(false);

  const handleCreateTemplate = async () => {
    if (!newTemplateName.trim()) {
      setSnackbar({ open: true, message: 'Template name is required', severity: 'error' });
      return;
    }
    // Simulate API call (replace with real service call)
    try {
      const newId = `template-${Date.now()}`;
      const newTemplate = {
        id: newId,
        name: newTemplateName,
        description: newTemplateDesc,
        defaultContent: '<p>Start creating your template here...</p>',
        variables: [],
      };
      setTemplateList(prev => [...prev, newTemplate]);
      setSelectedTemplateId(newId);
      setCurrentHtml(newTemplate.defaultContent);
      setSnackbar({ open: true, message: 'Template created successfully', severity: 'success' });
      closeNewDialog();
    } catch (err) {
      setSnackbar({ open: true, message: 'Failed to create template', severity: 'error' });
    }
  };

  // Rename Template Dialog handlers
  const openRenameDialog = () => {
    setRenameDialogOpen(true);
    setRenameTemplateName(selectedTemplate?.name || '');
  };
  const closeRenameDialog = () => setRenameDialogOpen(false);

  const handleRenameTemplate = () => {
    if (!renameTemplateName.trim()) {
      setSnackbar({ open: true, message: 'Template name is required', severity: 'error' });
      return;
    }
    setTemplateList(prev => prev.map(t => t.id === selectedTemplate.id ? { ...t, name: renameTemplateName } : t));
    setSnackbar({ open: true, message: 'Template renamed successfully', severity: 'success' });
    closeRenameDialog();
  };

  // Duplicate Template Dialog handlers
  const openDuplicateDialog = () => {
    setDuplicateDialogOpen(true);
    setDuplicateTemplateName(selectedTemplate?.name ? `${selectedTemplate.name} Copy` : 'Copy');
  };
  const closeDuplicateDialog = () => setDuplicateDialogOpen(false);

  const handleDuplicateTemplate = () => {
    if (!duplicateTemplateName.trim()) {
      setSnackbar({ open: true, message: 'Template name is required', severity: 'error' });
      return;
    }
    const newId = `template-${Date.now()}`;
    const newTemplate = {
      ...selectedTemplate,
      id: newId,
      name: duplicateTemplateName,
    };
    setTemplateList(prev => [...prev, newTemplate]);
    setSelectedTemplateId(newId);
    setCurrentHtml(newTemplate.defaultContent);
    setSnackbar({ open: true, message: 'Template duplicated successfully', severity: 'success' });
    closeDuplicateDialog();
  };

  // Delete Template Dialog handlers
  const openDeleteDialog = () => {
    setDeleteDialogOpen(true);
  };
  const closeDeleteDialog = () => setDeleteDialogOpen(false);

  const handleDeleteTemplate = () => {
    setTemplateList(prev => {
      const filtered = prev.filter(t => t.id !== selectedTemplate.id);
      // If the deleted template was selected, select the first remaining template
      if (selectedTemplateId === selectedTemplate.id && filtered.length > 0) {
        setSelectedTemplateId(filtered[0].id);
        setCurrentHtml(filtered[0].defaultContent);
      } else if (filtered.length === 0) {
        setSelectedTemplateId('');
        setCurrentHtml('');
      }
      return filtered;
    });
    setSnackbar({ open: true, message: 'Template deleted successfully', severity: 'success' });
    closeDeleteDialog();
  };

  return (
    <TooltipProvider>
      <div className="w-full min-h-screen bg-slate-900">
        <div className="w-full">
          <Typography variant="h4" fontWeight="bold" mb={4} color="white">
            Email Template Editor - Rich text using Tiptap
          </Typography>

          <Paper elevation={2} sx={{ mb: 4, p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="subtitle1" sx={{ minWidth: 180 }}>
              Select Template:
            </Typography>
            <Select
              value={selectedTemplateId}
              onChange={(e: SelectChangeEvent) => setSelectedTemplateId(e.target.value as string)}
              size="small"
              sx={{ minWidth: 220 }}
            >
              {templateList.map(template => (
                <MenuItem key={template.id} value={template.id}>
                  {template.name}
                </MenuItem>
              ))}
            </Select>
            <Button variant="contained" color="primary" sx={{ ml: 'auto' }} onClick={openNewDialog}>
              New Template
            </Button>
            <Button variant="outlined" color="secondary" sx={{ ml: 1 }} onClick={openRenameDialog} disabled={!selectedTemplate}>
              Rename
            </Button>
            <Button variant="outlined" color="secondary" sx={{ ml: 1 }} onClick={openDuplicateDialog} disabled={!selectedTemplate}>
              Duplicate
            </Button>
            <Button variant="outlined" color="error" sx={{ ml: 1 }} onClick={openDeleteDialog} disabled={!selectedTemplate || templateList.length <= 1}>
              Delete
            </Button>
          </Paper>

          <Box mb={2}>
            <Typography variant="h6">{selectedTemplate.name}</Typography>
            <Typography variant="body2" color="text.secondary">
              Available variables: {selectedTemplate.variables.map(String).map((v) => (
                <Box
                  key={v}
                  component="span"
                  sx={{
                    display: 'inline-block',
                    bgcolor: 'primary.light',
                    color: 'primary.dark',
                    px: 1,
                    py: 0.5,
                    borderRadius: 1,
                    fontSize: '0.85em',
                    mr: 1
                  }}
                >
                  {`{{.${v}}}`}
                </Box>
              ))}
            </Typography>
          </Box>

          <Paper elevation={1}>
            <Tabs value={activeTab} onChange={handleTabChange} aria-label="editor tabs">
              <Tab label="Edit" />
              <Tab label="Preview" />
            </Tabs>
            <Box p={3}>
              {activeTab === 0 && (
                <EmailTemplateEditor
                  initialContent={selectedTemplate.defaultContent}
                  templateId={selectedTemplate.id}
                  templateName={selectedTemplate.name}
                  originalTemplateName={selectedTemplate.name}
                  availableVariables={selectedTemplate.variables.map(String)}
                  previewData={previewData}
                  onHtmlChange={handleHtmlChange}
                />
              )}
              {activeTab === 1 && (
                <EmailPreview
                  html={currentHtml}
                  previewData={previewData}
                  templateId={selectedTemplate.id}
                  availableVariables={selectedTemplate.variables.map(String)}
                  onUpdatePreviewData={handleUpdatePreviewData}
                />
              )}
            </Box>
          </Paper>

          {/* New Template Dialog */}
          <Dialog open={newDialogOpen} onClose={closeNewDialog} maxWidth="xs" fullWidth>
            <DialogTitle>Create New Template</DialogTitle>
            <DialogContent>
              <TextField
                autoFocus
                margin="dense"
                label="Template Name"
                type="text"
                fullWidth
                value={newTemplateName}
                onChange={e => setNewTemplateName(e.target.value)}
                required
              />
              <TextField
                margin="dense"
                label="Description"
                type="text"
                fullWidth
                value={newTemplateDesc}
                onChange={e => setNewTemplateDesc(e.target.value)}
              />
            </DialogContent>
            <DialogActions>
              <Button onClick={closeNewDialog}>Cancel</Button>
              <Button onClick={handleCreateTemplate} variant="contained">Create</Button>
            </DialogActions>
          </Dialog>

          {/* Rename Template Dialog */}
          <Dialog open={renameDialogOpen} onClose={closeRenameDialog} maxWidth="xs" fullWidth>
            <DialogTitle>Rename Template</DialogTitle>
            <DialogContent>
              <TextField
                autoFocus
                margin="dense"
                label="Template Name"
                type="text"
                fullWidth
                value={renameTemplateName}
                onChange={e => setRenameTemplateName(e.target.value)}
                required
              />
            </DialogContent>
            <DialogActions>
              <Button onClick={closeRenameDialog}>Cancel</Button>
              <Button onClick={handleRenameTemplate} variant="contained">Save</Button>
            </DialogActions>
          </Dialog>

          {/* Duplicate Template Dialog */}
          <Dialog open={duplicateDialogOpen} onClose={closeDuplicateDialog} maxWidth="xs" fullWidth>
            <DialogTitle>Duplicate Template</DialogTitle>
            <DialogContent>
              <TextField
                autoFocus
                margin="dense"
                label="New Template Name"
                type="text"
                fullWidth
                value={duplicateTemplateName}
                onChange={e => setDuplicateTemplateName(e.target.value)}
                required
              />
            </DialogContent>
            <DialogActions>
              <Button onClick={closeDuplicateDialog}>Cancel</Button>
              <Button onClick={handleDuplicateTemplate} variant="contained">Duplicate</Button>
            </DialogActions>
          </Dialog>

          {/* Delete Template Dialog */}
          <Dialog open={deleteDialogOpen} onClose={closeDeleteDialog} maxWidth="xs" fullWidth>
            <DialogTitle>Delete Template</DialogTitle>
            <DialogContent>
              <Typography>Are you sure you want to delete the template "{selectedTemplate?.name}"?</Typography>
            </DialogContent>
            <DialogActions>
              <Button onClick={closeDeleteDialog}>Cancel</Button>
              <Button onClick={handleDeleteTemplate} variant="contained" color="error">Delete</Button>
            </DialogActions>
          </Dialog>

          {/* Snackbar for feedback */}
          <Snackbar
            open={snackbar.open}
            autoHideDuration={3000}
            onClose={() => setSnackbar(s => ({ ...s, open: false }))}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          >
            <Alert severity={snackbar.severity} sx={{ width: '100%' }}>
              {snackbar.message}
            </Alert>
          </Snackbar>
        </div>
      </div>
    </TooltipProvider>
  )
}