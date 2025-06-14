'use client'
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Play, ArrowRight, Zap, GitBranch, TestTube, Sparkles } from 'lucide-react';

export default function Forms() {
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setIsLoaded(true);
  }, []);

  const workflows = [
    {
      id: 'welcome',
      title: '5-Days Pass Sign Up & Reminders',
      description: 'Test the sign up and reminders experience flow',
      href: '/dashboard/forms/5dayspass',
      icon: Sparkles,
      color: 'from-purple-500 to-pink-500',
      status: 'Ready'
    },
    {
      id: 'employeekey',
      title: 'Employee Key Tagging, Submission & Retrieval',
      description: 'Test employee key submission and Retrieval',
      href: '/dashboard/forms/employeeKey/addTag',
      icon: GitBranch,
      color: 'from-blue-500 to-cyan-500',
      status: 'Ready'
    },
    {
      id: 'decisionmakers',
      title: "Decision Maker's Form Submission",
      description: "Test the decision maker's form subission flow",
      href: '/dashboard/forms/decisionMakers',
      icon: Zap,
      color: 'from-green-500 to-emerald-500',
      status: 'Ready'
    },
    {
      id: 'corporateprogram',
      title: 'Corporate Wellness Program Sign Up',
      description: 'Test the corporate wellness program flow',
      href: '/dashboard/forms/corporateWellness',
      icon: GitBranch,
      color: 'from-blue-500 to-cyan-500',
      status: 'Ready'
    },
    {
      id: 'membersappointment',
      title: "Decision Maker's Form Submission",
      description: "Test the decision maker's form subission flow",
      href: '/dashboard/forms/decisionMakers',
      icon: Zap,
      color: 'from-green-500 to-emerald-500',
      status: 'In Development'
    },
    {
      id: 'personalinfoform',
      title: '5-Days Pass Sign Up & Reminders',
      description: 'Test the sign up and reminders experience flow',
      href: '/dashboard/forms/5dayspass',
      icon: Sparkles,
      color: 'from-purple-500 to-pink-500',
      status: 'In Development'
    }
  ];

  return (
    <div className="min-h-screen bg-white -m-6">
      <main className="w-full px-6 py-12">
        {/* Header Section */}
        <div className={`text-center mb-16 transition-all duration-1000 transform ${
          isLoaded ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
        }`}>
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-xl mb-6">
            <TestTube className="w-8 h-8 text-gray-700" />
          </div>
          
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            UFC Fit & Gym Workflow Tester
          </h1>
          
          <p className="text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Test and simulate the UFC Fit & Gym workflows with this comprehensive testing suite. 
            Monitor performance, flow, catch bugs, and simulate smooth user experiences.
          </p>
          
          <div className="flex items-center justify-center gap-8 mt-8 text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              System Online
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              {workflows.filter(w => w.status === 'Ready').length} Tests Available
            </div>
          </div>
        </div>

        {/* Workflows Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {workflows.map((workflow, index) => {
            const Icon = workflow.icon;
            const isReady = workflow.status === 'Ready';
            
            return (
              <div
                key={workflow.id}
                className={`transition-all duration-700 transform ${
                  isLoaded 
                    ? 'translate-y-0 opacity-100' 
                    : 'translate-y-12 opacity-0'
                }`}
                style={{ transitionDelay: `${index * 100}ms` }}
                onMouseEnter={() => setHoveredCard(workflow.id)}
                onMouseLeave={() => setHoveredCard(null)}
              >
                <div className={`
                  relative group h-full bg-white border border-gray-200 rounded-lg p-6
                  transition-all duration-300 hover:shadow-lg hover:border-gray-300
                  ${!isReady ? 'opacity-60' : ''}
                `}>
                  
                  <div className="relative">
                    {/* Status Badge */}
                    <div className="flex items-center justify-between mb-4">
                      <div className={`
                        inline-flex items-center px-2 py-1 rounded-full text-xs font-medium
                        ${isReady 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-orange-100 text-orange-700'
                        }
                      `}>
                        {workflow.status}
                      </div>
                      
                      <div className="p-2 bg-gray-100 rounded-lg">
                        <Icon className="w-5 h-5 text-gray-600" />
                      </div>
                    </div>

                    {/* Content */}
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {workflow.title}
                    </h3>
                    
                    <p className="text-gray-600 text-sm leading-relaxed mb-6">
                      {workflow.description}
                    </p>

                    {/* Action Button */}
                    {isReady ? (
                      <Link 
                        href={workflow.href}
                        className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-gray-900 text-white rounded-lg font-medium transition-all duration-200 hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
                      >
                        <Play className="w-4 h-4" />
                        Run Test
                        <ArrowRight className={`w-4 h-4 transition-transform duration-200 ${hoveredCard === workflow.id ? 'translate-x-1' : ''}`} />
                      </Link>
                    ) : (
                      <div className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-gray-100 text-gray-500 rounded-lg font-medium cursor-not-allowed">
                        <TestTube className="w-4 h-4" />
                        In Development
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <div className={`text-center mt-16 transition-all duration-1000 transform ${
          isLoaded ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
        }`} style={{ transitionDelay: '600ms' }}>
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-full text-gray-600">
            <Sparkles className="w-4 h-4" />
            More workflows coming soon
            <Sparkles className="w-4 h-4" />
          </div>
        </div>
      </main>
    </div>
  );
}