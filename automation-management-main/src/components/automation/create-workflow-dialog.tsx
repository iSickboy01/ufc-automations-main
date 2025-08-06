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

const FORM_OPTIONS = [
  { value: "employee_tag_form", label: "Employee tag form" },
  { value: "employee_info_form", label: "Employee Info form" },
  { value: "recover_employee_key_form", label: "Recover Employee key form" },
  { value: "5days-pass", label: "5 days pass form" },
  { value: "corporate_wellness_form", label: "Corporate wellness form" },
  { value: "decision_makers_form", label: "Decision Makers form" },
  { value: "new_member_form", label: "New Member form" },
];

export function CreateWorkflowDialog({ children, onSuccess }: CreateWorkflowDialogProps) {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    trigger: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.trigger) newErrors.trigger = "Please select a form";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsLoading(true);
    try {
      // Compose trigger string for backend
      const trigger = `${formData.trigger}.submitted`;
      const workflowConfig = {
        trigger: {
          type: trigger,
          config: {},
        },
      };
      await createWorkflow(formData.name, trigger, workflowConfig, formData.description);
      // Reset form
      setFormData({ name: "", description: "", trigger: "" });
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
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto z-[100] bg-white">
        <DialogHeader>
          <DialogTitle>Create New Workflow</DialogTitle>
          <DialogDescription>
            Configure a new automation workflow with a form submission trigger.
          </DialogDescription>
        </DialogHeader>
        <Card className="bg-white">
          <CardHeader>
            <CardTitle>Workflow Details</CardTitle>
          </CardHeader>
          <CardContent className="bg-white">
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
                <Label>Select Trigger *</Label>
                <Select
                  value={formData.trigger}
                  onValueChange={(value) =>
                    setFormData({ ...formData, trigger: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a trigger..." />
                  </SelectTrigger>
                  <SelectContent className="bg-white shadow-lg z-[110] border">
                    {FORM_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value} className="bg-white hover:bg-gray-100">
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.trigger && <p className="text-sm text-red-500">{errors.trigger}</p>}
              </div>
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