export default function StylingTestPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-blue-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-center mb-8 text-gray-900">
          Styling Test Page
        </h1>
        
        {/* Test basic Tailwind classes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-red-500 text-white p-4 rounded-lg">
            <h2 className="text-xl font-semibold">Red Box</h2>
            <p>This should be red background with white text</p>
          </div>
          
          <div className="bg-blue-500 text-white p-4 rounded-lg">
            <h2 className="text-xl font-semibold">Blue Box</h2>
            <p>This should be blue background with white text</p>
          </div>
        </div>
        
        {/* Test custom primary colors */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-primary-500 text-white p-4 rounded-lg">
            <h3 className="font-semibold">Primary 500</h3>
            <p>Custom primary color</p>
          </div>
          
          <div className="bg-primary-600 text-white p-4 rounded-lg">
            <h3 className="font-semibold">Primary 600</h3>
            <p>Custom primary color</p>
          </div>
          
          <div className="bg-primary-700 text-white p-4 rounded-lg">
            <h3 className="font-semibold">Primary 700</h3>
            <p>Custom primary color</p>
          </div>
        </div>
        
        {/* Test buttons */}
        <div className="space-y-4">
          <button className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-3 rounded-lg font-medium">
            Primary Button
          </button>
          
          <button className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-lg font-medium ml-4">
            Gray Button
          </button>
        </div>
        
        {/* Test text colors */}
        <div className="mt-8 space-y-2">
          <p className="text-primary-600 font-semibold">Primary text color</p>
          <p className="text-gray-600">Gray text color</p>
          <p className="text-red-600">Red text color</p>
        </div>
      </div>
    </div>
  )
} 