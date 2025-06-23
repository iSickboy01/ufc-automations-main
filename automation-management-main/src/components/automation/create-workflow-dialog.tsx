"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { createWorkflow } from "@/app/actions";

interface CreateWorkflowDialogProps {
  children: React.ReactNode;
  onSuccess?: () => void;
}

export function CreateWorkflowDialog({ children, onSuccess }: CreateWorkflowDialogProps) {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    triggerType: "",
    trigger: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Generic options for demonstration
  const FORM_OPTIONS = [
    { value: "form_a", label: "Form A" },
    { value: "form_b", label: "Form B" },
    { value: "form_c", label: "Form C" },
  ];
  const TAG_OPTIONS = [
    { value: "tag_x", label: "Tag X" },
    { value: "tag_y", label: "Tag Y" },
    { value: "tag_z", label: "Tag Z" },
  ];

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.triggerType) newErrors.triggerType = "Trigger type is required";
    if (!formData.trigger) newErrors.trigger = "Please select a form or tag";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsLoading(true);
    try {
      // Compose trigger string for backend
      let trigger = "";
      if (formData.triggerType === "form_submission") {
        trigger = `form.submitted.${formData.trigger}`;
      } else if (formData.triggerType === "tag_change") {
        trigger = `tag.changed.${formData.trigger}`;
      }
      const workflowConfig = {
        trigger: {
          type: trigger,
          config: {},
        },
      };
      await createWorkflow(formData.name, trigger, workflowConfig, formData.description);
      // Reset form
      setFormData({ name: "", description: "", triggerType: "", trigger: "" });
      setErrors({});
      setOpen(false);
      onSuccess?.();
      alert("Workflow created successfully!");
    } catch (error) {
      console.error("Failed to create workflow:", error);
      alert("Failed to create workflow. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Workflow</DialogTitle>
          <DialogDescription>
            Configure a new automation workflow with triggers.
          </DialogDescription>
        </DialogHeader>
        <Card>
          <CardHeader>
            <CardTitle>Workflow Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">Workflow Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter workflow name..."
                />
                {errors.name && (
                  <p className="text-sm text-red-500">{errors.name}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe what this workflow does..."
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label>Trigger *</Label>
                <Select
                  value={formData.triggerType}
                  onValueChange={(value) =>
                    setFormData({ ...formData, triggerType: value, trigger: "" })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select trigger type..." />
                  </SelectTrigger>
                  <SelectContent className="bg-white shadow-lg">
                    <SelectItem value="form_submission">Form submission</SelectItem>
                    <SelectItem value="tag_change">Tag Added/Removed</SelectItem>
                  </SelectContent>
                </Select>
                {errors.triggerType && <p className="text-sm text-red-500">{errors.triggerType}</p>}
              </div>
              {formData.triggerType === "form_submission" && (
                <div className="space-y-2">
                  <Label>Select Form *</Label>
                  <Select
                    value={formData.trigger}
                    onValueChange={(value) =>
                      setFormData({ ...formData, trigger: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a form..." />
                    </SelectTrigger>
                    <SelectContent className="bg-white shadow-lg">
                      {FORM_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.trigger && <p className="text-sm text-red-500">{errors.trigger}</p>}
                </div>
              )}
              {formData.triggerType === "tag_change" && (
                <div className="space-y-2">
                  <Label>Select Tag *</Label>
                  <Select
                    value={formData.trigger}
                    onValueChange={(value) =>
                      setFormData({ ...formData, trigger: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a tag..." />
                    </SelectTrigger>
                    <SelectContent className="bg-white shadow-lg">
                      {TAG_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.trigger && <p className="text-sm text-red-500">{errors.trigger}</p>}
                </div>
              )}
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-blue-600 text-white hover:bg-blue-700"
                  disabled={isLoading}
                >
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create Workflow
                </Button>
              </DialogFooter>
            </form>
          </CardContent>
        </Card>
      </DialogContent>
    </Dialog>
  );
}