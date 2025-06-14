// types/email-templates.ts

// 1. Stronger enum for VariableType
export enum VariableTypeEnum {
	TEXT = 'text',
	DATE = 'date',
	NUMBER = 'number',
	EMAIL = 'email',
	URL = 'url',
	BOOLEAN = 'boolean'
  }
  
  export type VariableType = `${VariableTypeEnum}`;
  
  // 2. Shared base for variables
  export interface BaseVariable {
	key: string;
	name: string;
	type: VariableType;
	defaultValue?: string | null;
	description?: string | null;
  }
  
  // 3. Main template variable used in DB
  export interface TemplateVariable extends BaseVariable {
	id: string;
	required: boolean;
	emailTemplateId: string;
	createdAt?: Date;
	updatedAt?: Date;
  }
  
  // 4. Input-only version, e.g. from forms or seeds
  export type VariableInput = Omit<TemplateVariable, 'id' | 'emailTemplateId' | 'createdAt' | 'updatedAt'>;
  
  // 5. Custom variables (non-template-specific)
  export interface CustomVariable extends BaseVariable {
	id: string;
	defaultValue: string;
  }
  
  // 6. Template structure
  export interface EmailTemplate {
	id: string;
	name: string;
	variables: Array<keyof typeof defaultPreviewData>; // More type-safe than string[]
	defaultContent: string;
	description?: string;
  }
  
  // 7. Preview data used for rendering
  export interface PreviewData {
	[key: string]: string;
  }
  
  // 8. Default templates
  export const defaultTemplates: EmailTemplate[] = [
	{ 
	  id: 'welcome-email',
	  name: 'Welcome Email',
	  variables: ['firstName', 'lastName', 'companyName', 'loginLink'] as Array<keyof typeof defaultPreviewData>,
	  defaultContent: `
		<h2>Welcome to {{.companyName}}!</h2>
		<p>Hello {{.firstName}},</p>
		<p>Thank you for joining us. We're excited to have you on board!</p>
		<p>You can log in to your account using <a href="{{.loginLink}}">this link</a>.</p>
		<p>If you have any questions, please don't hesitate to reach out to our support team.</p>
		<p>Best regards,<br>The {{.companyName}} Team</p>
	  `
	},
	{ 
	  id: 'order-confirmation',
	  name: 'Order Confirmation',
	  variables: ['firstName', 'orderNumber', 'orderDate', 'totalAmount', 'deliveryAddress'] as Array<keyof typeof defaultPreviewData>,
	  defaultContent: `
		<h2>Order Confirmation</h2>
		<p>Dear {{.firstName}},</p>
		<p>Thank you for your order! We're processing it now.</p>
		<p><strong>Order #{{.orderNumber}}</strong> placed on {{.orderDate}}</p>
		<p>Your items will be shipped to:</p>
		<p>{{.deliveryAddress}}</p>
		<p>We'll send you another email when your package ships.</p>
		<p>Thank you for shopping with us!</p>
	  `
	},
  ];
  
  // 9. Preview example data
  export const defaultPreviewData: PreviewData = {
	firstName: 'Akkarapon',
	lastName: 'Phikulsri',
	companyName: 'Billowdev',
	email: 'akkarapon@billowdev.com',
	loginLink: 'https://www.billowdev.com',
	orderNumber: '12345',
	orderDate: 'March 28, 2025',
	totalAmount: '149.99',
	deliveryAddress: '999 Wisit, Mueng, Buengkan 38000'
  };
  
  // 10. Background styling for editor or preview
  export interface BackgroundSettings {
	bodyBgColor: string;
	containerBgColor: string;
	headerBgColor: string;
	contentBgColor: string;
	footerBgColor: string;
	maxWidth: string;
  }
  
  export const DEFAULT_BACKGROUND_SETTINGS: BackgroundSettings = {
	bodyBgColor: '#D9D9D9',
	containerBgColor: '#FFFFFF',
	headerBgColor: '#2b8fbe',
	contentBgColor: '#FFFFFF',
	footerBgColor: '#2b8fbe',
	maxWidth: '650px'
  };
  