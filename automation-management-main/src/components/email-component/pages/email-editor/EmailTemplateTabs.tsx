import React from 'react';
import { Tabs } from 'antd';
import type { TabsProps } from 'antd';
import EmailTemplateEditor from '@/components/email-component/editor/EmailTemplateEditor';
import EmailPreview from '../email-preview/EmailPreview';
import type { EmailTemplate } from '@/types/email-templates'; 

// Remove the local Template interface and use EmailTemplate instead
interface PreviewData {
  [key: string]: string;
}

interface EmailTemplateEditorProps {
  initialContent: string;
  templateId: string;
  availableVariables: (string | number)[]; // Update to match EmailTemplate
  previewData: PreviewData;
  onHtmlChange: (html: string) => void;
}

interface EmailPreviewProps {
  html: string;
  previewData: PreviewData;
  templateId: string;
  availableVariables: (string | number)[]; 
  onUpdatePreviewData: (data: PreviewData) => void;
}

interface EmailTemplateTabsProps {
  activeTab: string;
  setActiveTab: (key: string) => void;
  selectedTemplate: EmailTemplate; 
  currentHtml: string;
  previewData: PreviewData;
  handleHtmlChange: (html: string) => void;
  handleUpdatePreviewData: (data: PreviewData) => void;
}

const EmailTemplateTabs: React.FC<EmailTemplateTabsProps> = ({
  activeTab,
  setActiveTab,
  selectedTemplate,
  currentHtml,
  previewData,
  handleHtmlChange,
  handleUpdatePreviewData
}) => {
  // Convert variables to strings
  const stringVariables = selectedTemplate.variables.map(v => String(v));

  const items: TabsProps['items'] = [
    {
      key: 'edit',
      label: 'Edit',
      children: (
        <EmailTemplateEditor 
          initialContent={selectedTemplate.defaultContent}
          templateId={selectedTemplate.id}
          availableVariables={stringVariables} // Pass converted strings
          previewData={previewData}
          onHtmlChange={handleHtmlChange}
        />
      )
    },
    {
      key: 'preview',
      label: 'Preview',
      children: (
        <EmailPreview
          html={currentHtml}
          previewData={previewData}
          templateId={selectedTemplate.id}
          availableVariables={stringVariables} // Pass converted strings
          onUpdatePreviewData={handleUpdatePreviewData}
        />
      )
    }
  ];

  return (
    <Tabs 
      activeKey={activeTab} 
      onChange={setActiveTab} 
      items={items}
    />
  );
};

export default EmailTemplateTabs;