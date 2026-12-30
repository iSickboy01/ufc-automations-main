"use client"
import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import * as Tooltip from '@radix-ui/react-tooltip';

// Variable types
const VARIABLE_TYPES = ['TEXT', 'EMAIL', 'NUMBER', 'DATE', 'BOOLEAN', 'URL'] as const;
type VariableType = typeof VARIABLE_TYPES[number];

interface CustomVariable {
  id: string;
  name: string;
  key: string;
  type: VariableType;
  defaultValue: string;
  description?: string;
}

interface VariableConfigurationProps {
  existingVariables?: string[];
  onVariablesChange?: (variables: string[]) => void;
  templateId?: string;
}

const VariableConfiguration: React.FC<VariableConfigurationProps> = ({
  existingVariables = [],
  onVariablesChange,
  templateId = 'default',
}) => {
  const [variables, setVariables] = useState<CustomVariable[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVariable, setEditingVariable] = useState<CustomVariable | null>(null);
  const [formData, setFormData] = useState<Omit<CustomVariable, 'id'>>({
    name: '',
    key: '',
    type: 'TEXT',
    defaultValue: '',
    description: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ open: boolean, message: string, severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'success',
  });
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean, id: string | null }>({ open: false, id: null });

  // Load saved variables from localStorage on component mount
  useEffect(() => {
    const savedVariables = localStorage.getItem(`custom-variables-${templateId}`);
    if (savedVariables) {
      try {
        const parsedVariables = JSON.parse(savedVariables) as CustomVariable[];
        setVariables(parsedVariables);
      } catch (e) {
        console.error('Error loading saved variables', e);
      }
    } else {
      // Convert existing variable strings to CustomVariable objects
      const initialVariables = existingVariables.map(v => ({
        id: `var-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: v.charAt(0).toUpperCase() + v.slice(1).replace(/([A-Z])/g, ' $1').trim(),
        key: v,
        type: 'TEXT' as VariableType,
        defaultValue: '',
        description: ''
      }));
      setVariables(initialVariables);
    }
  }, [existingVariables, templateId]);

  // Update localStorage and notify parent when variables change
  useEffect(() => {
    localStorage.setItem(`custom-variables-${templateId}`, JSON.stringify(variables));
    if (onVariablesChange) {
      const variableKeys = variables.map(v => v.key);
      onVariablesChange(variableKeys);
    }
  }, [variables, templateId, onVariablesChange]);

  const openModal = (variable?: CustomVariable) => {
    if (variable) {
      setEditingVariable(variable);
      setFormData({
        name: variable.name,
        key: variable.key,
        type: variable.type,
        defaultValue: variable.defaultValue,
        description: variable.description || '',
      });
    } else {
      setEditingVariable(null);
      setFormData({ name: '', key: '', type: 'TEXT', defaultValue: '', description: '' });
    }
    setErrors({});
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setErrors({});
  };

  const formatVariableKey = (input: string) => {
    return input
      .trim()
      .replace(/\s+/g, '_')
      .replace(/[^a-zA-Z0-9_]/g, '')
      .replace(/^[0-9]/, '')
      .toLowerCase();
  };

  const validateKeyUniqueness = (value: string) => {
    if (!value) return '';
    if (editingVariable && editingVariable.key === value) return '';
    const exists = variables.some(v => v.key === value);
    return exists ? 'This variable key already exists' : '';
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Please input a display name';
    if (!formData.key.trim()) {
      newErrors.key = 'Please input a key';
    } else {
      const keyError = validateKeyUniqueness(formData.key);
      if (keyError) newErrors.key = keyError;
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (field === 'key') {
      const formattedKey = formatVariableKey(value);
      setFormData(prev => ({ ...prev, key: formattedKey }));
    }
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleSubmit = () => {
    if (!validateForm()) return;
    const newVariable: CustomVariable = {
      id: editingVariable?.id || `var-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: formData.name,
      key: formData.key,
      type: formData.type,
      defaultValue: formData.defaultValue || '',
      description: formData.description || '',
    };
    if (editingVariable) {
      setVariables(prev => prev.map(v => v.id === editingVariable.id ? newVariable : v));
      setToast({ open: true, message: 'Variable updated successfully', severity: 'success' });
    } else {
      setVariables(prev => [...prev, newVariable]);
      setToast({ open: true, message: 'Variable added successfully', severity: 'success' });
    }
    setIsModalOpen(false);
  };

  const handleDelete = (id: string) => {
    setDeleteConfirm({ open: true, id });
  };

  const confirmDelete = () => {
    if (deleteConfirm.id) {
      setVariables(prev => prev.filter(v => v.id !== deleteConfirm.id));
      setToast({ open: true, message: 'Variable deleted successfully', severity: 'success' });
    }
    setDeleteConfirm({ open: false, id: null });
  };

  const cancelDelete = () => {
    setDeleteConfirm({ open: false, id: null });
  };

  const handleToastClose = () => {
    setToast(prev => ({ ...prev, open: false }));
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h4 className="text-lg font-bold">Template Variables</h4>
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogTrigger asChild>
            <Button variant="default" onClick={() => openModal()}>
              <Plus className="mr-2 h-4 w-4" /> Add Variable
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>{editingVariable ? 'Edit Variable' : 'Add New Variable'}</DialogTitle>
              <DialogDescription>
                {editingVariable ? 'Edit the details of your variable.' : 'Add a new variable to your template.'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2 max-h-[70vh] overflow-y-auto">
              <div className="space-y-2">
                <Label htmlFor="name">Variable Name</Label>
                <Input
                  id="name"
                  placeholder="e.g. First Name"
                  value={formData.name}
                  onChange={e => handleInputChange('name', e.target.value)}
                  className={errors.name ? 'border-red-500' : ''}
                />
                {errors.name && <p className="text-sm text-red-500">{errors.name}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="key">Variable Key</Label>
                <Input
                  id="key"
                  placeholder="e.g. first_name"
                  value={formData.key}
                  onChange={e => handleInputChange('key', e.target.value)}
                  className={errors.key ? 'border-red-500' : ''}
                />
                {errors.key && <p className="text-sm text-red-500">{errors.key}</p>}
                <p className="text-xs text-gray-500">This is how you&apos;ll reference the variable in your template</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Type</Label>
                <Select value={formData.type} onValueChange={value => handleInputChange('type', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {VARIABLE_TYPES.map(type => (
                      <SelectItem key={type} value={type}>{type.charAt(0) + type.slice(1).toLowerCase()}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="defaultValue">Default Value</Label>
                <Input
                  id="defaultValue"
                  placeholder="Default value when no data is provided"
                  value={formData.defaultValue}
                  onChange={e => handleInputChange('defaultValue', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Optional description of the variable purpose"
                  value={formData.description}
                  onChange={e => handleInputChange('description', e.target.value)}
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={closeModal}>Cancel</Button>
              <Button variant="default" onClick={handleSubmit}>{editingVariable ? 'Update' : 'Add'}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      {variables.length === 0 ? (
        <Alert className="mb-4">
          <AlertTitle>No custom variables</AlertTitle>
          <AlertDescription>
            Add variables to personalize your email templates. Variables can be inserted in your email content using the format <code>{'{{.variableName}}'}</code>.
          </AlertDescription>
        </Alert>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Variable Name</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Key</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Default Value</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {variables.map(variable => (
                <tr key={variable.id}>
                  <td className="px-4 py-2 font-semibold text-gray-800">
                    <div className="flex items-center gap-2">
                      {variable.name}
                      {variable.description && (
                        <Tooltip.Root>
                          <Tooltip.Trigger asChild>
                            <span className="text-blue-500 cursor-pointer">
                              <svg width="16" height="16" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="#3b82f6" strokeWidth="2" /><text x="12" y="16" textAnchor="middle" fontSize="12" fill="#3b82f6">i</text></svg>
                            </span>
                          </Tooltip.Trigger>
                          <Tooltip.Content side="top" className="bg-white p-2 rounded shadow text-xs text-gray-700">
                            {variable.description}
                          </Tooltip.Content>
                        </Tooltip.Root>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-2">
                    <code className="bg-gray-100 px-2 py-1 rounded">{`{{.${variable.key}}}`}</code>
                  </td>
                  <td className="px-4 py-2">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800`}>
                      {variable.type.charAt(0) + variable.type.slice(1).toLowerCase()}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    {variable.defaultValue ? variable.defaultValue : <span className="text-gray-400">None</span>}
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => openModal(variable)}><Edit className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(variable.id)}><Trash2 className="h-4 w-4 text-red-600" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-4 text-sm text-gray-500 flex items-center gap-2">
        <svg width="16" height="16" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="#3b82f6" strokeWidth="2" /><text x="12" y="16" textAnchor="middle" fontSize="12" fill="#3b82f6">i</text></svg>
        Variables can be used throughout your email template using the format <code>{'{{.variableName}}'}</code>. Add custom variables to make your templates more flexible and dynamic.
      </p>
      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirm.open} onOpenChange={cancelDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Variable</DialogTitle>
            <DialogDescription>Are you sure you want to delete this variable? This will remove the variable from your template. Any instances of this variable in your template will need to be updated manually.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={cancelDelete}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Toast Notification */}
      {toast.open && (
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
      )}
    </div>
  );
};

export default VariableConfiguration;
