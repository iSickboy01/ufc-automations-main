'use client'

import { useState } from 'react';
import BackButton from '@/components/ui/back-button';
import MessageBox from '@/components/ui/message-box';

interface FormData {
  companyName: string;
  contactName: string;
  contactTitle: string;
  contactEmail: string;
  employeeCount: string;
}

export default function CorporateWellnessPage() {
  const [form, setForm] = useState<FormData>({
    companyName: '',
    contactName: '',
    contactTitle: '',
    contactEmail: '',
    employeeCount: ''
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string>('');
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

  // Validation patterns
  const patterns = {
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    name: /^[a-zA-Z\s'-]{2,}$/
  };

  // Employee count options
  const employeeCountOptions = [
    { value: '6-25', label: '6 - 25 Employees' },
    { value: '26-50', label: '26 - 50 Employees' },
    { value: '51-100', label: '51 - 100 Employees' },
    { value: '101-250', label: '101 - 250 Employees' },
    { value: '251-500', label: '251 - 500 Employees' },
    { value: '501-1000', label: '501 - 1000 Employees' },
    { value: '1000+', label: '1000+ Employees' }
  ];

  const validateField = (name: keyof FormData, value: string): string => {
    switch (name) {
      case 'companyName':
        return value.trim().length >= 2 ? '' : 'Company name must be at least 2 characters';
      case 'contactName':
        return patterns.name.test(value) ? '' : 'Contact name must be at least 2 characters, letters only';
      case 'contactTitle':
        return value.trim().length >= 2 ? '' : 'Contact title must be at least 2 characters';
      case 'contactEmail':
        return patterns.email.test(value) ? '' : 'Please enter a valid email address';
      case 'employeeCount':
        return value ? '' : 'Please select number of employees';
      default:
        return '';
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    setForm({ ...form, [name]: value });

    // Real-time validation
    const error = validateField(name as keyof FormData, value);
    setErrors(prev => ({ ...prev, [name]: error }));
  };

  const handleSubmit = async () => {
    // Clear previous messages
    setSuccess(false);
    setError('');

    const newErrors: Partial<Record<keyof FormData, string>> = {};
    (Object.keys(form) as Array<keyof FormData>).forEach(key => {
      const error = validateField(key, form[key]);
      if (error) newErrors[key] = error;
    });

    setErrors(newErrors);

    // Don't submit if there are errors
    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);
    try {
      const res = await fetch('/api/forms/corporate-wellness-submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      if (res.ok) {
        setSuccess(true);
        setError('');
        // Reset form after successful submission
        setForm({
          companyName: '',
          contactName: '',
          contactTitle: '',
          contactEmail: '',
          employeeCount: ''
        });
        setErrors({});
      } else {
        const errorData = await res.json().catch(() => ({}));
        setError(errorData.message || 'Failed to submit form. Please try again.');
        setSuccess(false);
      }
    } catch (err) {
      console.error(err);
      setError('Network error. Please check your connection and try again.');
      setSuccess(false);
    } finally {
      setLoading(false);
    }
  };

  const inputClass = (fieldName: keyof FormData) =>
    `w-full p-3 border rounded-lg transition-colors appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm ${errors[fieldName]
      ? 'border-red-500 focus:border-red-500'
      : 'border-gray-300 focus:border-blue-500'
    } focus:outline-none focus:ring-2 focus:ring-blue-200`;

  const selectClass = (fieldName: keyof FormData) =>
    `w-full p-3 border rounded-lg transition-colors appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 text-gray-900 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm ${errors[fieldName]
      ? 'border-red-500 focus:border-red-500'
      : 'border-gray-300 focus:border-blue-500'
    } focus:outline-none focus:ring-2 focus:ring-blue-200 bg-white`;

  return (
    <div className="max-w-2xl mx-auto mt-10 p-6 border rounded-xl shadow-lg bg-white">
      {/* Back Button */}
      <div className="mb-6">
        <BackButton />
      </div>

      <h1 className="text-3xl font-bold mb-4 text-gray-800 text-center">Corporate Wellness Program</h1>
      <p className="text-gray-600 mb-8 text-center">
        Transform your workplace culture with our comprehensive wellness solutions
      </p>

      <div className="space-y-6">
        {/* Company Name */}
        <div>
          <label className="block text-gray-700 text-sm font-medium mb-2">
            Company Name *
          </label>
          <input
            name="companyName"
            type="text"
            placeholder="Enter your company name"
            value={form.companyName}
            onChange={handleChange}
            className={inputClass('companyName')}
            required
          />
          {errors.companyName && (
            <p className="text-red-500 text-sm mt-1">{errors.companyName}</p>
          )}
        </div>

        {/* Contact Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Contact Name *
            </label>
            <input
              name="contactName"
              type="text"
              placeholder="Your full name"
              value={form.contactName}
              onChange={handleChange}
              className={inputClass('contactName')}
              required
            />
            {errors.contactName && (
              <p className="text-red-500 text-sm mt-1">{errors.contactName}</p>
            )}
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Contact Title *
            </label>
            <input
              name="contactTitle"
              type="text"
              placeholder="e.g., HR Manager, CEO"
              value={form.contactTitle}
              onChange={handleChange}
              className={inputClass('contactTitle')}
              required
            />
            {errors.contactTitle && (
              <p className="text-red-500 text-sm mt-1">{errors.contactTitle}</p>
            )}
          </div>
        </div>

        {/* Email Address */}
        <div>
          <label className="block text-gray-700 text-sm font-medium mb-2">
            Contact Email Address *
          </label>
          <input
            name="contactEmail"
            type="email"
            placeholder="your.email@company.com"
            value={form.contactEmail}
            onChange={handleChange}
            className={inputClass('contactEmail')}
            required
          />
          {errors.contactEmail && (
            <p className="text-red-500 text-sm mt-1">{errors.contactEmail}</p>
          )}
        </div>

        {/* Number of Employees */}
        <div>
          <label className="block text-gray-700 text-sm font-medium mb-2">
            Number of Employees *
          </label>
          <select
            name="employeeCount"
            value={form.employeeCount}
            onChange={handleChange}
            className={selectClass('employeeCount')}
            required
          >
            <option value="">Select employee count</option>
            {employeeCountOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {errors.employeeCount && (
            <p className="text-red-500 text-sm mt-1">{errors.employeeCount}</p>
          )}
        </div>

        {/* Special Offer Text */}
        <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
          <p className="text-blue-800 text-sm leading-relaxed">
            <strong>Special Member Offer:</strong> If a member, we are offering a complimentary 12-month Corporate Wellness program sponsorship for the first 15 members who get us in touch and enrolls.
          </p>
          <p className="text-blue-700 text-xs mt-2 italic">
            *Requires contact with the employee wellness decision maker (Human Resources, CEO, Owner or similar). Minimum 6 enrolled.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={loading}
        >
          {loading ? 'Submitting...' : 'Submit Corporate Wellness Request'}
        </button>

        {/* Message Boxes */}
        {success && (
          <MessageBox
            type="success"
            title="Success!"
            message="Your corporate wellness request has been submitted successfully! We'll be in touch soon."
            onClose={() => setSuccess(false)}
          />
        )}

        {error && (
          <MessageBox
            type="error"
            title="Submission Failed"
            message={error}
            onClose={() => setError('')}
          />
        )}
      </div>
    </div>
  );
}