"use client"
import React, { useState, useEffect } from 'react';
import { UniversalVariable, TemplateVariableUsage } from '@/types/email-templates';
import {
    getAllUniversalVariables,
    addTemplateVariableUsage,
    removeTemplateVariableUsage,
    getTemplateVariableUsage
} from '@/services/universalVariableService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, X, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface UniversalVariableSelectorProps {
    templateId: string;
    onVariablesChange?: (variables: string[]) => void;
}

const UniversalVariableSelector: React.FC<UniversalVariableSelectorProps> = ({
    templateId,
    onVariablesChange
}) => {
    const [standardVariables, setStandardVariables] = useState<UniversalVariable[]>([]);
    const [customVariables, setCustomVariables] = useState<UniversalVariable[]>([]);
    const [templateUsage, setTemplateUsage] = useState<TemplateVariableUsage[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedStandard, setSelectedStandard] = useState<string>('');
    const [selectedCustom, setSelectedCustom] = useState<string>('');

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

            // Notify parent
            if (onVariablesChange) {
                const variableKeys = [...templateUsage, newUsage].map(u => u.variable?.key || '').filter(Boolean);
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

            // Notify parent
            if (onVariablesChange) {
                const variableKeys = templateUsage.filter(u => u.id !== usageId).map(u => u.variable?.key || '').filter(Boolean);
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
                                <SelectContent>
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
                                <SelectContent>
                                    {getAvailableCustomVariables().map((variable) => (
                                        <SelectItem key={variable.id} value={variable.id}>
                                            {variable.name}
                                        </SelectItem>
                                    ))}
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
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => handleRemoveVariable(usage.id)}
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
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
        </div>
    );
};

export default UniversalVariableSelector;