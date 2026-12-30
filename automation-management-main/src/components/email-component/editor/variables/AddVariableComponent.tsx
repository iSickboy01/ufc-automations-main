import React, { useState, useCallback } from 'react';
import { Plus, Edit, Trash2, Loader2, Eye, EyeOff } from 'lucide-react';
import { addVariable, updateVariable, deleteVariable } from '@/services/emailTemplateService';
import type { TemplateVariable } from '@/types/email-templates';

// Radix UI and shadcn/ui imports
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import * as Tooltip from '@radix-ui/react-tooltip';

interface AddVariableComponentProps {
  existingVariables: string[];
  onAddVariable: (variable: string) => void;
  templateId?: string;
  onVariableAdded?: () => void;
  templateVariables?: TemplateVariable[]; // Add this to show existing variables
  onVariableUpdated?: () => void; // Add callback for updates
  onVariableDeleted?: () => void; // Add callback for deletions
}

const AddVariableComponent: React.FC<AddVariableComponentProps> = ({
  existingVariables,
  onAddVariable,
  templateId,
  onVariableAdded,
  templateVariables = [],
  onVariableUpdated,
  onVariableDeleted
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingVariable, setEditingVariable] = useState<TemplateVariable | null>(null);
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState<Record<string, boolean>>({});
  const [formattedVariableName, setFormattedVariableName] = useState('');
  const [formData, setFormData] = useState({
    variableName: '',
    displayName: '',
    variableType: 'TEXT' as 'TEXT' | 'EMAIL' | 'NUMBER' | 'DATE' | 'BOOLEAN' | 'URL',
    defaultValue: '',
    description: '',
    required: false
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ open: boolean, message: string, severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success'
  });
  const [showVariablesList, setShowVariablesList] = useState(false);

  // Format a variable key to follow conventions
  const formatVariableKey = (input: string) => {
    return input
      .trim()
      .replace(/\s+/g, '')      // Remove spaces
      .replace(/[^a-zA-Z0-9]/g, '') // Remove special characters
      .replace(/^[0-9]/, '')     // Ensure doesn't start with a number
      .replace(/^\w/, c => c.toLowerCase()); // Start with lowercase
  };

  const validateKeyUniqueness = (value: string) => {
    if (!value) return '';

    // Check against existing variables, but allow editing the same variable
    const exists = existingVariables.includes(value);
    if (isEditMode && editingVariable && editingVariable.key === value) {
      return ''; // Allow editing the same variable
    }
    return exists ? 'This variable already exists' : '';
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.variableName.trim()) {
      newErrors.variableName = 'Please input a variable name';
    } else {
      const keyError = validateKeyUniqueness(formattedVariableName || formatVariableKey(formData.variableName));
      if (keyError) {
        newErrors.variableName = keyError;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));

    if (field === 'variableName') {
      const formattedName = formatVariableKey(value as string);
      setFormattedVariableName(formattedName);
    }

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const resetForm = () => {
    setFormData({
      variableName: '',
      displayName: '',
      variableType: 'TEXT',
      defaultValue: '',
      description: '',
      required: false
    });
    setFormattedVariableName('');
    setErrors({});
    setIsEditMode(false);
    setEditingVariable(null);
  };

  const showToast = (severity: 'success' | 'error', message: string) => {
    setToast({ open: true, message, severity });
  };

  const handleToastClose = () => {
    setToast(prev => ({ ...prev, open: false }));
  };

  const openAddModal = () => {
    setIsEditMode(false);
    setEditingVariable(null);
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (variable: TemplateVariable) => {
    setIsEditMode(true);
    setEditingVariable(variable);
    setFormData({
      variableName: variable.key,
      displayName: variable.name,
      variableType: variable.type,
      defaultValue: variable.defaultValue || '',
      description: variable.description || '',
      required: variable.required
    });
    setFormattedVariableName(variable.key);
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    console.log('handleSubmit called with:', {
      templateId,
      formData,
      isEditMode,
      editingVariable
    });

    try {
      setLoading(true);

      // Use the formatted variable name from state, or format the form value as fallback
      const variableName = formattedVariableName || formatVariableKey(formData.variableName);

      console.log('Variable name formatted:', variableName);

      if (isEditMode && editingVariable && templateId) {
        // Update existing variable
        console.log('Updating existing variable:', editingVariable.id);
        try {
          const updatePayload = {
            key: variableName,
            name: formData.displayName || variableName.charAt(0).toUpperCase() + variableName.slice(1).replace(/([A-Z])/g, ' $1').trim(),
            type: formData.variableType,
            required: formData.required,
            description: formData.description || null,
            defaultValue: formData.defaultValue || null
          };

          console.log('Update payload:', updatePayload);

          await updateVariable(templateId, editingVariable.id, updatePayload);

          showToast('success', `Variable {{.${variableName}}} updated successfully`);

          // Call the callback to refresh variables from database
          if (onVariableUpdated) {
            onVariableUpdated();
          }
        } catch (error) {
          console.error('Error updating variable in database:', error);
          showToast('error', 'Failed to update variable in database');
          setLoading(false);
          return;
        }
      } else if (templateId) {
        // Add new variable
        console.log('Adding new variable to template:', templateId);
        try {
          const addPayload = {
            key: variableName,
            name: formData.displayName || variableName.charAt(0).toUpperCase() + variableName.slice(1).replace(/([A-Z])/g, ' $1').trim(),
            type: formData.variableType,
            required: formData.required,
            description: formData.description || null,
            defaultValue: formData.defaultValue || null
          };

          console.log('Add payload:', addPayload);

          await addVariable(templateId, addPayload);

          showToast('success', `Variable {{.${variableName}}} added to database successfully`);

          // Call the callback to refresh variables from database
          if (onVariableAdded) {
            onVariableAdded();
          }
        } catch (error) {
          console.error('Error adding variable to database:', error);
          showToast('error', 'Failed to add variable to database');
          setLoading(false);
          return;
        }
      } else {
        console.log('No templateId provided, skipping database save');
      }

      // Update local state
      onAddVariable(variableName);
      setIsModalOpen(false);
      resetForm();
      setLoading(false);
    } catch (error) {
      console.error('Error in handleSubmit:', error);
      setLoading(false);
    }
  };

  const handleDeleteVariable = async (variable: TemplateVariable) => {
    if (!templateId) return;

    try {
      setDeleteLoading(prev => ({ ...prev, [variable.id]: true }));

      await deleteVariable(templateId, variable.id);

      showToast('success', `Variable {{.${variable.key}}} deleted successfully`);

      // Call the callback to refresh variables from database
      if (onVariableDeleted) {
        onVariableDeleted();
      }
    } catch (error) {
      console.error('Error deleting variable:', error);
      showToast('error', 'Failed to delete variable');
    } finally {
      setDeleteLoading(prev => ({ ...prev, [variable.id]: false }));
    }
  };

  const getVariableTypeColor = (type: string) => {
    const colors = {
      TEXT: 'bg-blue-100 text-blue-800',
      EMAIL: 'bg-green-100 text-green-800',
      NUMBER: 'bg-purple-100 text-purple-800',
      DATE: 'bg-orange-100 text-orange-800',
      BOOLEAN: 'bg-red-100 text-red-800',
      URL: 'bg-indigo-100 text-indigo-800'
    };
    return colors[type as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  return (
    <>
      <div className="space-y-3">
        {/* Header with Add button and toggle */}
        <div className="flex justify-center items-center gap-3">
          <Button variant="outline" size="sm" onClick={openAddModal} className="flex-shrink-0">
            <Plus className="mr-1 h-3 w-3" />
            Add Variable
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowVariablesList(!showVariablesList)}
            className="flex-shrink-0 text-xs px-3"
          >
            {showVariablesList ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
            <span className="ml-1">{showVariablesList ? 'Hide' : 'Show'}</span>
          </Button>
        </div>

        {/* Variables List */}
        {showVariablesList && (
          <Card className="overflow-hidden">
            <CardHeader className="pb-3">
              <CardTitle className="text-base text-center">Template Variables</CardTitle>
              <CardDescription className="text-xs text-center">
                Manage variables for this email template
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {templateVariables.length === 0 ? (
                <div className="text-center py-4 text-gray-500">
                  <p className="text-sm">No variables created yet.</p>
                  <p className="text-xs">Click &quot;Add Variable&quot; to get started.</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {templateVariables.map((variable) => (
                    <div key={variable.id} className="flex items-center justify-between p-2 border rounded-md hover:bg-gray-50">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1 mb-1">
                          <code className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded text-xs font-mono truncate">
                            {`{{.${variable.key}}}`}
                          </code>
                          <Badge variant="secondary" className={`text-xs ${getVariableTypeColor(variable.type)}`}>
                            {variable.type}
                          </Badge>
                          {variable.required && (
                            <Badge variant="destructive" className="text-xs">
                              Required
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs font-medium text-gray-900 truncate">{variable.name}</p>
                        {variable.description && (
                          <p className="text-xs text-gray-500 mt-0.5 truncate">{variable.description}</p>
                        )}
                        {variable.defaultValue && (
                          <p className="text-xs text-gray-400 mt-0.5 truncate">
                            Default: {variable.defaultValue}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                        <Tooltip.Root>
                          <Tooltip.Trigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditModal(variable)}
                              className="h-6 w-6 p-0"
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                          </Tooltip.Trigger>
                          <Tooltip.Content side="top">Edit variable</Tooltip.Content>
                        </Tooltip.Root>
                        <Tooltip.Root>
                          <Tooltip.Trigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteVariable(variable)}
                              disabled={deleteLoading[variable.id]}
                              className="h-6 w-6 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              {deleteLoading[variable.id] ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Trash2 className="h-3 w-3" />
                              )}
                            </Button>
                          </Tooltip.Trigger>
                          <Tooltip.Content side="top">Delete variable</Tooltip.Content>
                        </Tooltip.Root>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Add/Edit Variable Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{isEditMode ? 'Edit Variable' : 'Add New Variable'}</DialogTitle>
            <DialogDescription>
              {isEditMode ? 'Edit the details of your variable.' : 'Create a new variable that can be used in your email template.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="variableName">Variable Name (Key)</Label>
              <Input
                id="variableName"
                placeholder="e.g. firstName, companyName, orderDate"
                value={formData.variableName}
                onChange={(e) => handleInputChange('variableName', e.target.value)}
                className={errors.variableName ? 'border-red-500' : ''}
              />
              {errors.variableName && (
                <p className="text-sm text-red-500">{errors.variableName}</p>
              )}
              <p className="text-xs text-gray-500">
                This will be converted to camelCase format automatically
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="displayName">Display Name</Label>
              <Input
                id="displayName"
                placeholder="e.g. First Name, Company Name"
                value={formData.displayName}
                onChange={(e) => handleInputChange('displayName', e.target.value)}
              />
              <p className="text-xs text-gray-500">
                Human-readable name for this variable
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="variableType">Variable Type</Label>
              <Select
                value={formData.variableType}
                onValueChange={(value) => handleInputChange('variableType', value as 'TEXT' | 'EMAIL' | 'NUMBER' | 'DATE' | 'BOOLEAN' | 'URL')}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select variable type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TEXT">Text</SelectItem>
                  <SelectItem value="EMAIL">Email</SelectItem>
                  <SelectItem value="NUMBER">Number</SelectItem>
                  <SelectItem value="DATE">Date</SelectItem>
                  <SelectItem value="BOOLEAN">Yes/No</SelectItem>
                  <SelectItem value="URL">URL</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="defaultValue">Default Value</Label>
              <Input
                id="defaultValue"
                placeholder="Default value when no data is provided"
                value={formData.defaultValue}
                onChange={(e) => handleInputChange('defaultValue', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Optional description of what this variable is used for"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                rows={2}
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="required"
                checked={formData.required}
                onCheckedChange={(checked) => handleInputChange('required', checked as boolean)}
              />
              <Label htmlFor="required" className="text-sm font-normal">
                Required variable
              </Label>
            </div>

            <div className="bg-gray-50 p-3 rounded-md">
              <p className="text-sm text-gray-600 mb-2">
                This variable will be available in your template using:
              </p>
              <code className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-sm font-mono">
                {'{{.'}
                {formattedVariableName || formData.variableName || 'variableName'}
                {'}}'}
              </code>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEditMode ? 'Update' : 'Add'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Toast Notification */}
      <Dialog open={toast.open} onOpenChange={handleToastClose}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Notification</DialogTitle>
          </DialogHeader>
          <Alert variant={toast.severity === 'error' ? 'destructive' : 'default'}>
            <AlertTitle>{toast.severity === 'success' ? 'Success' : 'Error'}</AlertTitle>
            <AlertDescription>{toast.message}</AlertDescription>
          </Alert>
          <DialogFooter>
            <Button onClick={handleToastClose}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AddVariableComponent;
