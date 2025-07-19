"use client"
import { useState } from 'react'
import EmailTemplateManager from '@/components/email-component/editor/EmailTemplateManager'
import { EmailTemplateWithRelations } from '@/services/emailTemplateService'

export default function EditorPage() {
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplateWithRelations | null>(null)
  const [currentHtml, setCurrentHtml] = useState<string>('')

  const handleSelectTemplate = (template: EmailTemplateWithRelations, html: string) => {
    setSelectedTemplate(template)
    setCurrentHtml(html)
  }

  return (
    <main>
      <EmailTemplateManager
        onSelectTemplate={handleSelectTemplate}
      />
    </main>
  )
}