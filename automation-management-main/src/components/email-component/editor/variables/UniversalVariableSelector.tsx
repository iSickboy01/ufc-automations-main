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
}

const UniversalVariableSelector: React.FC<UniversalVariableSelectorProps> = ({
    templateId,
    onVariablesChange,
    onInsertVariable
}) => {
    const [standardVariables, setStandardVariables] = useState<UniversalVariable[]>([]);
    const [customVariables, setCustomVariables] = useState<UniversalVariable[]>([]);
    const [templateUsage, setTemplateUsage] = useState<TemplateVariableUsage[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedStandard, setSelectedStandard] = useState<string>('');
    const [selectedCustom, setSelectedCustom] = useState<string>('');
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [createLoading, setCreateLoading] = useState(false);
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

    const handleAddVariable = async (variableId: string, category: 'standard' | 'custom') => {
        try {
            const newUsage = await addTemplateVariableUsage(templateId, variableId);
            setTemplateUsage(prev => [...prev, newUsage]);

            // Clear selection
            if (category === 'standard') {
                setSelectedStandard('');
            } else {
                setSelectedCustom('');
            }

            // Notify parent with updated variables
            if (onVariablesChange) {
                const updatedUsage = [...templateUsage, newUsage];
                const variableKeys = updatedUsage.map(u => u.variable?.key || '').filter(Boolean);
                onVariablesChange(variableKeys);
            }
        } catch (error) {
            console.error('Error adding variable:', error);
        }
    };

    const handleRemoveVariable = async (usageId: string) => {
        try {
            await removeTemplateVariableUsage(templateId, usageId);
            setTemplateUsage(prev => prev.filter(u => u.id !== usageId));

            // Notify parent with updated variables
            if (onVariablesChange) {
                const updatedUsage = templateUsage.filter(u => u.id !== usageId);
                const variableKeys = updatedUsage.map(u => u.variable?.key || '').filter(Boolean);
                onVariablesChange(variableKeys);
            }
        } catch (error) {
            console.error('Error removing variable:', error);
        }
    };

    const getAvailableStandardVariables = () => {
        const usedIds = templateUsage.map(u => u.universalVariableId);
        return standardVariables.filter(v => !usedIds.includes(v.id));
    };

    const getAvailableCustomVariables = () => {
        const usedIds = templateUsage.map(u => u.universalVariableId);
        return customVariables.filter(v => !usedIds.includes(v.id));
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

            // Add to local state
            setCustomVariables(prev => [...prev, newVariable]);

            // Reset form
            setNewVariableForm({
                key: '',
                name: '',
                type: 'TEXT',
                defaultValue: '',
                description: ''
            });

            setIsCreateModalOpen(false);

            // Automatically add the new variable to the template
            await handleAddVariable(newVariable.id, 'custom');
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
                            <Select value={selectedStandard} onValueChange={setSelectedStandard}>
                                <SelectTrigger className="w-48">
                                    <SelectValue placeholder="Add standard variable" />
                                </SelectTrigger>
                                <SelectContent className="bg-white border shadow-lg">
                                    {getAvailableStandardVariables().map((variable) => (
                                        <SelectItem key={variable.id} value={variable.id}>
                                            {variable.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        {selectedStandard && (
                            <div className="flex items-center gap-2">
                                <Button
                                    size="sm"
                                    onClick={() => handleAddVariable(selectedStandard, 'standard')}
                                >
                                    <Plus className="h-4 w-4 mr-1" />
                                    Add
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setSelectedStandard('')}
                                >
                                    Cancel
                                </Button>
                            </div>
                        )}
                    </div>

                    {/* Custom Variables */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <h4 className="font-medium text-sm">Custom Variables</h4>
                            <Select value={selectedCustom} onValueChange={setSelectedCustom}>
                                <SelectTrigger className="w-48">
                                    <SelectValue placeholder="Add custom variable" />
                                </SelectTrigger>
                                <SelectContent className="bg-white border shadow-lg">
                                    <SelectItem
                                        value="CREATE_NEW"
                                        onSelect={() => {
                                            setSelectedCustom('');
                                            setIsCreateModalOpen(true);
                                        }}
                                    >
                                        <div className="flex items-center gap-2 text-blue-600">
                                            <Plus className="h-4 w-4" />
                                            Create New Variable
                                        </div>
                                    </SelectItem>
                                    {getAvailableCustomVariables().length > 0 && (
                                        <>
                                            <div className="h-px bg-gray-200 my-1" />
                                            {getAvailableCustomVariables().map((variable) => (
                                                <SelectItem key={variable.id} value={variable.id}>
                                                    {variable.name}
                                                </SelectItem>
                                            ))}
                                        </>
                                    )}
                                </SelectContent>
                            </Select>
                        </div>
                        {selectedCustom && (
                            <div className="flex items-center gap-2">
                                <Button
                                    size="sm"
                                    onClick={() => handleAddVariable(selectedCustom, 'custom')}
                                >
                                    <Plus className="h-4 w-4 mr-1" />
                                    Add
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setSelectedCustom('')}
                                >
                                    Cancel
                                </Button>
                            </div>
                        )}
                    </div>

                    {/* Current Variables */}
                    {templateUsage.length > 0 ? (
                        <div className="space-y-2">
                            <h4 className="font-medium text-sm">Current Variables</h4>
                            <div className="space-y-2">
                                {templateUsage.map((usage) => (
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
                                        <div className="flex items-center gap-1">
                                            {onInsertVariable && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => onInsertVariable(usage.variable?.key || '')}
                                                    title="Insert variable into editor"
                                                >
                                                    Insert
                                                </Button>
                                            )}
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => handleRemoveVariable(usage.id)}
                                            >
                                                <X className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <Alert>
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>
                                No variables selected. Add variables to personalize your email templates.
                                Variables can be inserted in your email content using the format <code>{'{{contact.variableName}}'}</code>.
                            </AlertDescription>
                        </Alert>
                    )}
                </CardContent>
            </Card>

            {/* Create New Variable Modal */}
            <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
                <DialogContent className="sm:max-w-[500px]">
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
                                <SelectContent className="bg-white border shadow-lg">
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

                    <DialogFooter>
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