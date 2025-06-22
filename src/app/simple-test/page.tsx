export default function SimpleTestPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-primary-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-center mb-8 text-primary-600">
          Simple Styling Test
        </h1>
        
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-semibold mb-4 text-gray-900">
            If you can see this styled content, Tailwind CSS is working!
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="bg-primary-500 text-white p-4 rounded-lg">
              <h3 className="font-semibold">Primary 500 Background</h3>
              <p>This should be blue with white text</p>
            </div>
            
            <div className="bg-primary-600 text-white p-4 rounded-lg">
              <h3 className="font-semibold">Primary 600 Background</h3>
              <p>This should be darker blue with white text</p>
            </div>
          </div>
          
          <div className="space-y-4">
            <button className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-3 rounded-lg font-medium">
              Primary Button
            </button>
            
            <button className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-lg font-medium ml-4">
              Gray Button
            </button>
          </div>
          
          <div className="mt-6 p-4 bg-gray-100 rounded-lg">
            <p className="text-gray-700">
              <strong>Success!</strong> If you can see all the colors and styling above, 
              your Tailwind CSS configuration is working correctly.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
} 