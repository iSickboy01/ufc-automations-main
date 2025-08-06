'use client'
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { deleteWorkflow } from "@/app/actions";

interface DeleteWorkflowDialogProps {
  workflowId: string;
  onSuccess: () => void;
  children: React.ReactNode;
}

export function DeleteWorkflowDialog({
  workflowId,
  onSuccess,
  children,
}: DeleteWorkflowDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    setLoading(true);
    try {
      await deleteWorkflow(workflowId);
      setOpen(false);
      onSuccess();
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <span onClick={() => setOpen(true)} style={{ cursor: "pointer" }}>
        {children}
      </span>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="z-[100] bg-white">
          <DialogTitle>Delete Workflow</DialogTitle>
          <p className="text-gray-600">Are you sure you want to delete this workflow? This action cannot be undone.</p>
          <DialogFooter className="bg-white">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={loading}>
              Cancel
            </Button>
            <Button
              onClick={handleDelete}
              disabled={loading}
              className="bg-red-600 text-white hover:bg-red-700 border-none"
            >
              {loading ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}