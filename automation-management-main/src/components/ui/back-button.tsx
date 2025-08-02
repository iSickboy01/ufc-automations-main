'use client'

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

interface BackButtonProps {
    href?: string;
    text?: string;
    className?: string;
}

export default function BackButton({
    href = '/dashboard/forms',
    text = 'Back to Forms',
    className = ''
}: BackButtonProps) {
    return (
        <Link
            href={href}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:text-gray-900 transition-colors duration-200 ${className}`}
        >
            <ArrowLeft className="w-4 h-4" />
            {text}
        </Link>
    );
} 