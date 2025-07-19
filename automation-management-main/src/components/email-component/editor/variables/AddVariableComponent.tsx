import React, { useState, useCallback } from 'react';
import { Plus, Loader2 } from 'lucide-react';
import { addVariable } from '@/services/emailTemplateService';

// Radix UI and shadcn/ui imports
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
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

interface AddVariableComponentProps {
  existingVariables: string[];
  onAddVariable: (variable: string) => void;
  templateId?: string;
}

const AddVariableComponent: React.FC<AddVariableComponentProps> = ({
  existingVariables,
  onAddVariable,
  templateId
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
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

    const exists = existingVariables.includes(value);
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
  };

  const showToast = (severity: 'success' | 'error', message: string) => {
    setToast({ open: true, message, severity });
  };

  const handleToastClose = () => {
    setToast(prev => ({ ...prev, open: false }));
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);

      // Use the formatted variable name from state, or format the form value as fallback
      const variableName = formattedVariableName || formatVariableKey(formData.variableName);

      // If templateId is provided, save to database
      if (templateId) {
        try {
          await addVariable(templateId, {
            key: variableName,
            name: formData.displayName || variableName.charAt(0).toUpperCase() + variableName.slice(1).replace(/([A-Z])/g, ' $1').trim(),
            type: formData.variableType,
            required: formData.required,
            description: formData.description || null,
            defaultValue: formData.defaultValue || null
          });

          showToast('success', `Variable {{.${variableName}}} added to database successfully`);
        } catch (error) {
          console.error('Error adding variable to database:', error);
          showToast('error', 'Failed to add variable to database');
          setLoading(false);
          return;
        }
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

  return (
    <>
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" className="mb-4">
            <Plus className="mr-2 h-4 w-4" />
            Add New Variable
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Variable</DialogTitle>
            <DialogDescription>
              Create a new variable that can be used in your email template.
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
              Add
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