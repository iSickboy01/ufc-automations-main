"use client";
import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
    Mail,
    MessageSquare,
    Webhook,
    Database,
    Hash,
    Clock,
    Split,
    Search,
    Zap
} from "lucide-react";
import type { EnhancedAction } from "@/lib/inngest/workflowActions";

interface ActionSelectionDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectAction: (action: EnhancedAction) => void;
    actions: EnhancedAction[];
}

// Icon mapping for action categories
const getActionIcon = (category: string, icon?: string) => {
    if (icon) {
        const iconMap: { [key: string]: React.ComponentType<any> } = {
            mail: Mail,
            "message-square": MessageSquare,
            webhook: Webhook,
            database: Database,
            hash: Hash,
            clock: Clock,
            split: Split,
            zap: Zap,
        };
        return iconMap[icon] || Mail;
    }

    const categoryIconMap: { [key: string]: React.ComponentType<any> } = {
        communication: Mail,
        integration: Webhook,
        data: Database,
        logic: Hash,
    };
    return categoryIconMap[category] || Mail;
};

// Category color mapping
const getCategoryColor = (category: string) => {
    const colorMap: { [key: string]: string } = {
        communication: "bg-blue-100 text-blue-800 border-blue-200",
        integration: "bg-purple-100 text-purple-800 border-purple-200",
        data: "bg-green-100 text-green-800 border-green-200",
        logic: "bg-orange-100 text-orange-800 border-orange-200",
    };
    return colorMap[category] || "bg-gray-100 text-gray-800 border-gray-200";
};

export default function ActionSelectionDialog({
    isOpen,
    onClose,
    onSelectAction,
    actions
}: ActionSelectionDialogProps) {
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedCategory, setSelectedCategory] = useState<string>("all");

    // Filter actions based on search and category
    const filteredActions = actions.filter(action => {
        const matchesSearch = action.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (action.description?.toLowerCase() || "").includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === "all" || action.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    // Get unique categories
    const uniqueCategories = actions.map(a => a.category).filter(Boolean);
    const categories = ["all", ...Array.from(new Set(uniqueCategories))];

    const handleActionSelect = (action: EnhancedAction) => {
        onSelectAction(action);
        onClose();
        setSearchTerm("");
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col z-[100] bg-white">
                <DialogHeader className="flex-shrink-0">
                    <DialogTitle className="text-xl font-semibold">Add Action</DialogTitle>
                </DialogHeader>

                <div className="flex flex-col flex-1 min-h-0">
                    {/* Search Bar */}
                    <div className="mb-4 flex-shrink-0">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                placeholder="Search actions..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                    </div>

                    {/* Category Filter */}
                    <div className="mb-4 flex flex-wrap gap-2 flex-shrink-0">
                        {categories.map((category) => (
                            <Button
                                key={category}
                                variant={selectedCategory === category ? "default" : "outline"}
                                size="sm"
                                onClick={() => setSelectedCategory(category || "all")}
                                className="text-xs"
                            >
                                {category === "all" ? "All" : (category || "").charAt(0).toUpperCase() + (category || "").slice(1)}
                            </Button>
                        ))}
                    </div>

                    {/* Actions List */}
                    <div className="flex-1 overflow-y-auto min-h-0">
                        <div className="grid grid-cols-1 gap-3 pb-4">
                            {filteredActions.map((action) => {
                                const IconComponent = getActionIcon(action.category || "communication", action.icon);
                                const categoryColor = getCategoryColor(action.category || "communication");

                                return (
                                    <div
                                        key={action.kind}
                                        className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 cursor-pointer transition-all duration-200"
                                        onClick={() => handleActionSelect(action)}
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className="flex-shrink-0">
                                                <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                                                    <IconComponent className="h-5 w-5 text-gray-600" />
                                                </div>
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <h3 className="font-medium text-gray-900 truncate">
                                                        {action.name}
                                                    </h3>
                                                    {action.category && (
                                                        <Badge variant="outline" className={`text-xs ${categoryColor}`}>
                                                            {action.category}
                                                        </Badge>
                                                    )}
                                                </div>

                                                <p className="text-sm text-gray-600 mb-2">
                                                    {action.description}
                                                </p>

                                                {action.supportsConditionals && (
                                                    <div className="flex items-center gap-1 text-xs text-gray-500">
                                                        <Zap className="h-3 w-3" />
                                                        Supports conditions
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {filteredActions.length === 0 && (
                            <div className="text-center py-8 text-gray-500">
                                <Search className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                                <p>No actions found matching your search.</p>
                            </div>
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
} 