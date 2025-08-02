"use client";
import React from "react";
import NewAutomationEditor from "@/components/automation-editor/new-automation-editor";

// Sample workflow for testing
const sampleWorkflow = {
    id: "test-workflow",
    name: "Test Workflow",
    trigger: "Form Submission",
    created_at: new Date().toISOString(),
    enabled: true,
    description: "Test workflow for the new editor",
    workflow: {
        actions: [
            {
                id: "action-1",
                name: "Send Welcome Email",
                kind: "send_email",
                inputs: {
                    to: "!ref($.event.data.email)",
                    subject: "Welcome!",
                    template: "template-1"
                }
            }
        ],
        edges: [
            {
                from: "$source",
                to: "action-1"
            }
        ]
    }
};

export default function TestNewEditorPage() {
    return (
        <div className="h-screen">
            <NewAutomationEditor workflow={sampleWorkflow} />
        </div>
    );
} 