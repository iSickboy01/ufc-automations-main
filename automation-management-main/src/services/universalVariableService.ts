// src/services/universalVariableService.ts
import { UniversalVariable, TemplateVariableUsage } from '@/types/email-templates';

// Fetch all universal variables
export async function getAllUniversalVariables(category?: 'standard' | 'custom'): Promise<UniversalVariable[]> {
    const url = category
        ? `/api/universal-variables?category=${category}`
        : '/api/universal-variables';

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error('Failed to fetch universal variables');
    }

    return response.json();
}

// Fetch a specific universal variable by ID
export async function getUniversalVariableById(id: string): Promise<UniversalVariable> {
    const response = await fetch(`/api/universal-variables/${id}`);

    if (!response.ok) {
        throw new Error('Failed to fetch universal variable');
    }

    return response.json();
}

// Create a new universal variable
export async function createUniversalVariable(variable: Omit<UniversalVariable, 'id' | 'createdAt' | 'updatedAt'>): Promise<UniversalVariable> {
    const response = await fetch('/api/universal-variables', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(variable),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create universal variable');
    }

    return response.json();
}

// Update a universal variable
export async function updateUniversalVariable(
    id: string,
    variable: Partial<Omit<UniversalVariable, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<UniversalVariable> {
    const response = await fetch(`/api/universal-variables/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(variable),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update universal variable');
    }

    return response.json();
}

// Delete a universal variable
export async function deleteUniversalVariable(id: string): Promise<void> {
    const response = await fetch(`/api/universal-variables/${id}`, {
        method: 'DELETE',
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete universal variable');
    }
}

// Get template variable usage
export async function getTemplateVariableUsage(templateId: string): Promise<TemplateVariableUsage[]> {
    const response = await fetch(`/api/templates/${templateId}/variable-usage`);

    if (!response.ok) {
        throw new Error('Failed to fetch template variable usage');
    }

    return response.json();
}

// Add variable usage to template
export async function addTemplateVariableUsage(
    templateId: string,
    universalVariableId: string,
    required: boolean = false
): Promise<TemplateVariableUsage> {
    const response = await fetch(`/api/templates/${templateId}/variable-usage`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            universalVariableId,
            required,
        }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to add variable usage to template');
    }

    return response.json();
}

// Remove variable usage from template
export async function removeTemplateVariableUsage(templateId: string, usageId: string): Promise<void> {
    const response = await fetch(`/api/templates/${templateId}/variable-usage/${usageId}`, {
        method: 'DELETE',
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to remove variable usage from template');
    }
}

// Helper function to get variable keys from template usage
export function getVariableKeysFromUsage(usage: TemplateVariableUsage[]): string[] {
    return usage.map(u => u.variable?.key || '').filter(Boolean);
}

// Helper function to get variables by category
export async function getVariablesByCategory(category: 'standard' | 'custom'): Promise<UniversalVariable[]> {
    return getAllUniversalVariables(category);
}