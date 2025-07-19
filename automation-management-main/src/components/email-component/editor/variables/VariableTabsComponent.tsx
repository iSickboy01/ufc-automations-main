// src/components/VariableTabsComponent.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { Edit, Trash2, Loader2 } from 'lucide-react';
import { updatePreviewData, deleteVariable, updateVariable } from '@/services/emailTemplateService';

// Radix UI and shadcn/ui imports
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import * as Tooltip from '@radix-ui/react-tooltip';

interface VariableTabsProps {
  availableVariables: string[];
  insertVariable: (variable: string) => void;
  previewMode: boolean;
  localPreviewData: Record<string, any>;
  setLocalPreviewData: React.Dispatch<React.SetStateAction<Record<string, any>>>;
  onEditVariable?: (variable: string) => void;
  onDeleteVariable?: (variable: string) => void;
  templateId?: string;
}

const VariableTabs: React.FC<VariableTabsProps> = ({
  availableVariables,
  insertVariable,
  previewMode,
  localPreviewData,
  setLocalPreviewData,
  onEditVariable,
  onDeleteVariable,
  templateId
}) => {
  const [activeTab, setActiveTab] = useState<string>("variables");
  const [saving, setSaving] = useState<boolean>(false);
  const [deleteLoading, setDeleteLoading] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<{ open: boolean, message: string, severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success'
  });

  // Handle updating preview data in the database
  const handleUpdatePreviewData = async (key: string, value: string) => {
    // Update local state immediately for responsive UI
    const updatedData = {
      ...localPreviewData,
      [key]: value
    };

    setLocalPreviewData(updatedData);

    // If template ID is provided, save to database
    if (templateId) {
      try {
        setSaving(true);
        await updatePreviewData(templateId, updatedData);
        setSaving(false);
      } catch (error) {
        console.error('Error saving preview data:', error);
        setSaving(false);
        showToast('error', 'Failed to save preview data');
      }
    }
  };

  // Handle variable deletion with proper database update
  const handleDeleteVariable = async (variable: string) => {
    if (!templateId) {
      if (onDeleteVariable) {
        onDeleteVariable(variable);
      }
      return;
    }

    try {
      // Set loading state for this specific variable
      setDeleteLoading(prev => ({ ...prev, [variable]: true }));

      // First, we need to get the variable ID from the key
      // This would require adding a function to get variables by template ID
      const variables = await getVariablesByTemplateId(templateId);
      const variableToDelete = variables.find((v: { key: string; id: string }) => v.key === variable);

      if (!variableToDelete) {
        showToast('error', `Variable ${variable} not found`);
        setDeleteLoading(prev => ({ ...prev, [variable]: false }));
        return;
      }

      // Delete from database
      await deleteVariable(templateId, variableToDelete.id);

      // Update local state via the callback
      if (onDeleteVariable) {
        onDeleteVariable(variable);
      }

      // Remove from preview data
      const updatedPreviewData = { ...localPreviewData };
      delete updatedPreviewData[variable];
      setLocalPreviewData(updatedPreviewData);

      // Update preview data in database
      await updatePreviewData(templateId, updatedPreviewData);

      showToast('success', `Variable {{.${variable}}} deleted successfully`);
    } catch (error) {
      console.error('Error deleting variable:', error);
      showToast('error', 'Failed to delete variable');
    } finally {
      setDeleteLoading(prev => ({ ...prev, [variable]: false }));
    }
  };

  const showToast = (severity: 'success' | 'error', message: string) => {
    setToast({ open: true, message, severity });
  };

  const handleToastClose = () => {
    setToast(prev => ({ ...prev, open: false }));
  };

  return (
    <Tooltip.Provider>
      <div className="w-full">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="variables" className="flex items-center gap-2">
              <Badge variant="secondary" className="h-2 w-2 rounded-full bg-blue-500" />
              Variables
            </TabsTrigger>
            {previewMode && (
              <TabsTrigger value="test-data" className="flex items-center gap-2">
                <Badge variant="secondary" className="h-2 w-2 rounded-full bg-green-500" />
                Test Data {saving && '(Saving...)'}
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="variables" className="mt-4">
            <div className="flex flex-col gap-2 max-h-[400px] overflow-auto">
              {availableVariables.map((variable) => (
                <div key={variable} className="flex justify-between items-center p-2 rounded-lg border hover:bg-gray-50">
                  <Button
                    onClick={() => insertVariable(variable)}
                    disabled={previewMode}
                    variant="ghost"
                    className="text-left flex-grow justify-start bg-transparent hover:bg-gray-100"
                  >
                    <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-mono">
                      {`{{.${variable}}}`}
                    </span>
                  </Button>

                  {!previewMode && (
                    <div className="flex items-center gap-1 ml-2">
                      {onEditVariable && (
                        <Tooltip.Root>
                          <Tooltip.Trigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onEditVariable(variable)}
                              className="h-8 w-8 p-0"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </Tooltip.Trigger>
                          <Tooltip.Content side="top">Edit variable</Tooltip.Content>
                        </Tooltip.Root>
                      )}

                      {onDeleteVariable && (
                        <Tooltip.Root>
                          <Tooltip.Trigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteVariable(variable)}
                              disabled={deleteLoading[variable]}
                              className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              {deleteLoading[variable] ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                            </Button>
                          </Tooltip.Trigger>
                          <Tooltip.Content side="top">Remove variable</Tooltip.Content>
                        </Tooltip.Root>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </TabsContent>

          {previewMode && (
            <TabsContent value="test-data" className="mt-4">
              <div className="flex flex-col gap-3 max-h-[400px] overflow-auto">
                {availableVariables.map((key) => (
                  <div key={key} className="space-y-2">
                    <label className="text-xs text-gray-500 font-medium">{key}</label>
                    <Input
                      value={localPreviewData[key] || ''}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        handleUpdatePreviewData(key, e.target.value)
                      }
                      className="w-full"
                      size={1}
                    />
                  </div>
                ))}
              </div>
            </TabsContent>
          )}
        </Tabs>

        {/* Toast Notification */}
        {toast.open && (
          <Alert className="fixed bottom-4 right-4 w-auto max-w-sm z-50">
            <AlertTitle>{toast.severity === 'success' ? 'Success' : 'Error'}</AlertTitle>
            <AlertDescription>{toast.message}</AlertDescription>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleToastClose}
              className="absolute top-2 right-2 h-6 w-6 p-0"
            >
              ×
            </Button>
          </Alert>
        )}
      </div>
    </Tooltip.Provider>
  );
};

// This function needs to be implemented in the component
// or imported from your service
async function getVariablesByTemplateId(templateId: string) {
  const response = await fetch(`/api/templates/${templateId}/variables`);
  if (!response.ok) {
    throw new Error('Failed to fetch variables');
  }
  return response.json();
}

export default VariableTabs;