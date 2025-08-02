"use client";
import React, { createContext, useContext } from "react";
import type { EnhancedAction } from "@/lib/inngest/workflowActions";

const ActionsContext = createContext<EnhancedAction[]>([]);

export const useActions = () => {
    const context = useContext(ActionsContext);
    if (!context) {
        throw new Error("useActions must be used within an ActionsProvider");
    }
    return context;
};

export const ActionsProvider = ({ children, actions }: { children: React.ReactNode; actions: EnhancedAction[] }) => {
    return (
        <ActionsContext.Provider value={actions}>
            {children}
        </ActionsContext.Provider>
    );
}; 