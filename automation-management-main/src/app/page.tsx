import Link from 'next/link'

export default function Home() {
  return (
    <main className="min-h-screen bg-white text-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-8">
            Welcome to Automation Hub
          </h1>
          <p className="text-xl text-gray-600 mb-12">
            Streamline your workflows with powerful form automation and management tools
          </p>
          
          <div className="flex justify-center space-x-4">
            <Link
              href="/dashboard"
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg text-lg font-medium transition-colors"
            >
              Go to Dashboard
            </Link>
            <Link
              href="/auth/login"
              className="border border-gray-300 text-gray-900 px-8 py-3 rounded-lg text-lg font-medium hover:bg-gray-100 transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>

        <div className="mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            {
              title: "Forms",
              description: "Create and manage dynamic forms with ease"
            },
            {
              title: "Automations",
              description: "Build powerful workflows and triggers"
            },
            {
              title: "Email Templates",
              description: "Design beautiful email templates"
            },
            {
              title: "SMS Templates",
              description: "Create SMS message templates"
            },
          ].map((item, index) => (
            <div
              key={index}
              className="bg-white p-6 rounded-lg shadow-sm border border-gray-200"
            >
              <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
              <p className="text-gray-600">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}
