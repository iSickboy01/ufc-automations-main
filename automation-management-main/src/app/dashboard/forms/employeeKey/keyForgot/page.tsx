'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import BackButton from '@/components/ui/back-button';
import MessageBox from '@/components/ui/message-box';

function KeyForgotPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  // Email validation
  const isValidEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSubmit = async (e: React.FormEvent | React.KeyboardEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      setError('Please enter your email address');
      return;
    }

    if (!isValidEmail(email.trim())) {
      setError('Please enter a valid email address');
      return;
    }

    setIsLoading(true);
    setError('');
    setSuccess(false);

    try {
      const response = await fetch('/api/forms/employee-submits/key-forgot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim()
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to recover employee key');
      }

      // Show success message
      setSuccess(true);
      setEmail('');

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred while recovering your key');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToForm = () => {
    router.push('employeeForm');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Back Button */}
        <div className="flex justify-start">
          <BackButton />
        </div>

        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Recover Employee Key
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Enter your email address to recover your employee key
          </p>
        </div>

        {!success ? (
          <div className="mt-8 space-y-6">
            <div>
              <label htmlFor="email" className="sr-only">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !isLoading) {
                    handleSubmit(e);
                  }
                }}
              />
            </div>

            {error && (
              <MessageBox
                type="error"
                title="Error"
                message={error}
                onClose={() => setError('')}
              />
            )}

            <div>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isLoading}
                className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Recovering Key...' : 'Recover Employee Key'}
              </button>
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={handleBackToForm}
                className="text-indigo-600 hover:text-indigo-500 text-sm font-medium"
              >
                ← Back to Employee Form
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            <MessageBox
              type="success"
              title="Request Received"
              message="Your request has been received and you'll receive an email with your employee key if your email is in our system. Please check your email inbox (and spam folder) within the next few minutes."
              showCloseButton={false}
            />

            <div>
              <button
                onClick={handleBackToForm}
                className="w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                Back to Employee Form
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default KeyForgotPage;