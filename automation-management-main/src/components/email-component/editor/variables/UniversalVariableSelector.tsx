"use client"
import React, { useState, useEffect } from 'react';
import { UniversalVariable, TemplateVariableUsage } from '@/types/email-templates';
import {
    getAllUniversalVariables,
    addTemplateVariableUsage,
    removeTemplateVariableUsage,
    getTemplateVariableUsage,
    createUniversalVariable
} from '@/services/universalVariableService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, X, AlertCircle, Settings } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface UniversalVariableSelectorProps {
    templateId: string;
    onVariablesChange?: (variables: string[]) => void;
    onInsertVariable?: (variableName: string) => void;
    onDataRefresh?: (refreshFn: () => Promise<void>) => void;
}

const UniversalVariableSelector: React.FC<UniversalVariableSelectorProps> = ({
    templateId,
    onVariablesChange,
    onInsertVariable,
    onDataRefresh
}) => {
    const [standardVariables, setStandardVariables] = useState<UniversalVariable[]>([]);
    const [customVariables, setCustomVariables] = useState<UniversalVariable[]>([]);
    const [templateUsage, setTemplateUsage] = useState<TemplateVariableUsage[]>([]);
    const [loading, setLoading] = useState(true);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [createLoading, setCreateLoading] = useState(false);
    const [insertingVariables, setInsertingVariables] = useState<Set<string>>(new Set());
    const [newVariableForm, setNewVariableForm] = useState({
        key: '',
        name: '',
        type: 'TEXT' as 'TEXT' | 'EMAIL' | 'NUMBER' | 'DATE' | 'BOOLEAN' | 'URL',
        defaultValue: '',
        description: ''
    });

    useEffect(() => {
        loadData();
    }, [templateId]);

    // Provide refresh function to parent
    useEffect(() => {
        if (onDataRefresh) {
            onDataRefresh(loadData);
        }
    }, [onDataRefresh]);

    const loadData = async () => {
        try {
            setLoading(true);
            const [standard, custom, usage] = await Promise.all([
                getAllUniversalVariables('standard'),
                getAllUniversalVariables('custom'),
                getTemplateVariableUsage(templateId)
            ]);

            setStandardVariables(standard);
            setCustomVariables(custom);
            setTemplateUsage(usage);

            // Notify parent of current variables
            if (onVariablesChange) {
                const variableKeys = usage.map(u => u.variable?.key || '').filter(Boolean);
                onVariablesChange(variableKeys);
            }
        } catch (error) {
            console.error('Error loading variables:', error);
        } finally {
            setLoading(false);
        }
    };

    // Handle direct variable insertion from dropdown
    const handleVariableSelect = async (variableId: string, category: 'standard' | 'custom') => {
        if (variableId === 'CREATE_NEW') {
            setIsCreateModalOpen(true);
            return;
        }

        try {
            // Prevent multiple rapid insertions
            if (insertingVariables.has(variableId)) {
                return;
            }
            
            setInsertingVariables(prev => new Set(prev).add(variableId));

            // Always insert variable into editor (allow multiple insertions)
            const variable = [...standardVariables, ...customVariables].find(v => v.id === variableId);
            if (variable && onInsertVariable) {
                onInsertVariable(variable.key);
            }

            // Only add to template usage if not already there
            const existingUsage = templateUsage.find(u => u.universalVariableId === variableId);
            let updatedUsage = templateUsage;
            
            if (!existingUsage) {
                const newUsage = await addTemplateVariableUsage(templateId, variableId);
                updatedUsage = [...templateUsage, newUsage];
                setTemplateUsage(updatedUsage);
            }

            // Always update parent with current variables from template usage
            // This ensures the EmailTemplateEditor gets the updated variable list
            const currentVariableKeys = updatedUsage
                .map(u => u.variable?.key || '')
                .filter(Boolean)
                .filter((key, index, arr) => arr.indexOf(key) === index); // Remove duplicates

            if (onVariablesChange) {
                onVariablesChange(currentVariableKeys);
            }

        } catch (error) {
            console.error('Error handling variable selection:', error);
        } finally {
            // Remove from inserting set after a delay
            setTimeout(() => {
                setInsertingVariables(prev => {
                    const newSet = new Set(prev);
                    newSet.delete(variableId);
                    return newSet;
                });
            }, 500); // Reduced cooldown to 500ms
        }
    };

    const getAvailableStandardVariables = () => {
        // Return all standard variables - don't filter out used ones
        // This allows the same variable to be inserted multiple times
        return standardVariables;
    };

    const getAvailableCustomVariables = () => {
        // Return all custom variables - don't filter out used ones
        // This allows the same variable to be inserted multiple times
        return customVariables;
    };

    const handleCreateCustomVariable = async () => {
        if (!newVariableForm.key || !newVariableForm.name) {
            return;
        }

        try {
            setCreateLoading(true);

            // Format the key to follow conventions
            const formattedKey = newVariableForm.key
                .trim()
                .replace(/\s+/g, '')
                .replace(/[^a-zA-Z0-9]/g, '')
                .replace(/^[0-9]/, '')
                .replace(/^\w/, c => c.toLowerCase());

            const newVariable = await createUniversalVariable({
                key: formattedKey,
                name: newVariableForm.name,
                type: newVariableForm.type,
                defaultValue: newVariableForm.defaultValue || null,
                description: newVariableForm.description || null,
                category: 'custom',
                isSystem: false
            });

            // Add to local custom variables list
            setCustomVariables(prev => [...prev, newVariable]);

            // Automatically add to template usage and insert
            const newUsage = await addTemplateVariableUsage(templateId, newVariable.id);
            setTemplateUsage(prev => [...prev, newUsage]);

            // Notify parent with updated variables
            if (onVariablesChange) {
                const updatedUsage = [...templateUsage, newUsage];
                const variableKeys = updatedUsage.map(u => u.variable?.key || '').filter(Boolean);
                onVariablesChange(variableKeys);
            }

            // Insert the new variable into editor
            if (onInsertVariable) {
                onInsertVariable(newVariable.key);
            }

            // Reset form and close modal
            setNewVariableForm({
                key: '',
                name: '',
                type: 'TEXT',
                defaultValue: '',
                description: ''
            });
            setIsCreateModalOpen(false);

        } catch (error) {
            console.error('Error creating custom variable:', error);
        } finally {
            setCreateLoading(false);
        }
    };

    if (loading) {
        return (
            <Card>
                <CardContent className="p-4">
                    <div className="flex items-center justify-center py-4">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">Template Variables</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Standard Variables */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <h4 className="font-medium text-sm">Standard Variables</h4>
                            <Select 
                                value={''} 
                                onValueChange={(value) => {
                                    if (value && !insertingVariables.has(value)) {
                                        handleVariableSelect(value, 'standard');
                                    }
                                }}
                                disabled={loading}
                            >
                                <SelectTrigger className="w-48">
                                    <SelectValue placeholder={loading ? "Loading..." : "Select to insert"} />
                                </SelectTrigger>
                                <SelectContent className="bg-white border shadow-lg z-[110]">
                                    {getAvailableStandardVariables().map((variable) => (
                                        <SelectItem 
                                            key={variable.id} 
                                            value={variable.id}
                                            disabled={insertingVariables.has(variable.id)}
                                        >
                                            <div className="flex items-center gap-2">
                                                {insertingVariables.has(variable.id) && (
                                                    <div className="w-3 h-3 border border-gray-300 border-t-blue-500 rounded-full animate-spin" />
                                                )}
                                                {variable.name}
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Custom Variables */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <h4 className="font-medium text-sm">Custom Variables</h4>
                            <Select 
                                value={''} 
                                onValueChange={(value) => {
                                    if (value === 'CREATE_NEW') {
                                        setIsCreateModalOpen(true);
                                    } else if (value && !insertingVariables.has(value)) {
                                        handleVariableSelect(value, 'custom');
                                    }
                                }}
                                disabled={loading}
                            >
                                <SelectTrigger className="w-48">
                                    <SelectValue placeholder={loading ? "Loading..." : "Select to insert"} />
                                </SelectTrigger>
                                <SelectContent className="bg-white border shadow-lg z-[110]">
                                    <SelectItem value="CREATE_NEW">
                                        <div className="flex items-center gap-2 text-blue-600">
                                            <Plus className="h-4 w-4" />
                                            Create New Variable
                                        </div>
                                    </SelectItem>
                                    {getAvailableCustomVariables().length > 0 && (
                                        <>
                                            <div className="h-px bg-gray-200 my-1" />
                                            {getAvailableCustomVariables().map((variable) => (
                                                <SelectItem 
                                                    key={variable.id} 
                                                    value={variable.id}
                                                    disabled={insertingVariables.has(variable.id)}
                                                >
                                                    <div className="flex items-center gap-2">
                                                        {insertingVariables.has(variable.id) && (
                                                            <div className="w-3 h-3 border border-gray-300 border-t-blue-500 rounded-full animate-spin" />
                                                        )}
                                                        {variable.name}
                                                    </div>
                                                </SelectItem>
                                            ))}
                                        </>
                                    )}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Current Variables */}
                    {templateUsage.length > 0 ? (
                        <div className="space-y-2">
                            <h4 className="font-medium text-sm">Variables in Template</h4>
                            <div className="space-y-2">
                                {/* Show unique variables only - no duplicates */}
                                {templateUsage
                                    .filter((usage, index, arr) => 
                                        // Keep only the first occurrence of each variable
                                        arr.findIndex(u => u.universalVariableId === usage.universalVariableId) === index
                                    )
                                    .map((usage) => (
                                        <div key={usage.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-medium">
                                                    {usage.variable?.name || 'Unknown Variable'}
                                                </span>
                                                <Badge variant={usage.variable?.category === 'standard' ? 'default' : 'secondary'}>
                                                    {usage.variable?.category}
                                                </Badge>
                                                {usage.required && (
                                                    <Badge variant="destructive">Required</Badge>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                            </div>
                            <div className="text-xs text-gray-500 mt-2 p-2 bg-blue-50 rounded">
                                <strong>Note:</strong> To remove variables, delete them directly from the editor content and save the template.
                            </div>
                        </div>
                    ) : (
                        <Alert>
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>
                                No variables in this template. Select variables from the dropdowns above to add and insert them into your email content.
                                Variables use the format <code>{'{{contact.variableName}}'}</code>.
                            </AlertDescription>
                        </Alert>
                    )}
                </CardContent>
            </Card>

            {/* Create New Variable Modal */}
            <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
                <DialogContent className="sm:max-w-[500px] bg-white border border-gray-200 shadow-lg z-[100]">
                    <DialogHeader>
                        <DialogTitle>Create New Custom Variable</DialogTitle>
                        <DialogDescription>
                            Create a new custom variable that can be used across multiple email templates.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="variableKey">Variable Key</Label>
                            <Input
                                id="variableKey"
                                placeholder="e.g. customerName, orderDate"
                                value={newVariableForm.key}
                                onChange={(e) => setNewVariableForm(prev => ({ ...prev, key: e.target.value }))}
                            />
                            <p className="text-xs text-gray-500">
                                This will be converted to camelCase format automatically
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="variableName">Display Name</Label>
                            <Input
                                id="variableName"
                                placeholder="e.g. Customer Name, Order Date"
                                value={newVariableForm.name}
                                onChange={(e) => setNewVariableForm(prev => ({ ...prev, name: e.target.value }))}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="variableType">Variable Type</Label>
                            <Select
                                value={newVariableForm.type}
                                onValueChange={(value) => setNewVariableForm(prev => ({ ...prev, type: value as any }))}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select variable type" />
                                </SelectTrigger>
                                <SelectContent className="bg-white border shadow-lg z-[110]">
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
                                value={newVariableForm.defaultValue}
                                onChange={(e) => setNewVariableForm(prev => ({ ...prev, defaultValue: e.target.value }))}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="description">Description</Label>
                            <Textarea
                                id="description"
                                placeholder="Optional description of what this variable is used for"
                                value={newVariableForm.description}
                                onChange={(e) => setNewVariableForm(prev => ({ ...prev, description: e.target.value }))}
                                rows={2}
                            />
                        </div>

                        <div className="bg-gray-50 p-3 rounded-md">
                            <p className="text-sm text-gray-600 mb-2">
                                This variable will be available in your templates using:
                            </p>
                            <code className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-sm font-mono">
                                {'{{contact.'}
                                {newVariableForm.key || 'variableName'}
                                {'}}'}
                            </code>
                        </div>
                    </div>

                    <DialogFooter className="bg-white">
                        <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleCreateCustomVariable}
                            disabled={createLoading || !newVariableForm.key || !newVariableForm.name}
                        >
                            {createLoading ? 'Creating...' : 'Create & Add'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default UniversalVariableSelector;