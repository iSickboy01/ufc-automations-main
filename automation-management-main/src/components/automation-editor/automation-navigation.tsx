"use client";

import { SaveButton } from "@/components/automation-editor/save-button";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

interface AutomationNavigationProps {
    workflow: any;
}

export default function AutomationNavigation({ workflow }: AutomationNavigationProps) {
    const router = useRouter();

    return (
        <div className="flex items-center justify-between bg-white/95 backdrop-blur-sm border-b border-gray-200 px-6 py-4 shadow-lg rounded-b-xl mx-4 mt-0 mb-4 ">
            {/* Back Button */}
            <Button
                variant="ghost"
                onClick={() => router.push("/dashboard/automation")}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 px-4 py-2 rounded-lg transition-all duration-200"
            >
                <ArrowLeft className="w-4 h-4" />
                Back to Workflows
            </Button>

            {/* Save Button */}
            <SaveButton workflowDraft={workflow} />
        </div>
    );
} 