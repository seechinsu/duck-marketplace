export default function StyleTest() {
  return (
    <div className="p-8 space-y-4">
      <h2 className="text-2xl font-bold text-primary-600">Primary Color Test</h2>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-primary-50 p-4 rounded-lg">
          <p className="text-primary-900">Primary 50</p>
        </div>
        <div className="bg-primary-100 p-4 rounded-lg">
          <p className="text-primary-900">Primary 100</p>
        </div>
        <div className="bg-primary-200 p-4 rounded-lg">
          <p className="text-primary-900">Primary 200</p>
        </div>
        <div className="bg-primary-300 p-4 rounded-lg">
          <p className="text-primary-900">Primary 300</p>
        </div>
        <div className="bg-primary-400 p-4 rounded-lg">
          <p className="text-white">Primary 400</p>
        </div>
        <div className="bg-primary-500 p-4 rounded-lg">
          <p className="text-white">Primary 500</p>
        </div>
        <div className="bg-primary-600 p-4 rounded-lg">
          <p className="text-white">Primary 600</p>
        </div>
        <div className="bg-primary-700 p-4 rounded-lg">
          <p className="text-white">Primary 700</p>
        </div>
        <div className="bg-primary-800 p-4 rounded-lg">
          <p className="text-white">Primary 800</p>
        </div>
        <div className="bg-primary-900 p-4 rounded-lg">
          <p className="text-white">Primary 900</p>
        </div>
      </div>
      
      <div className="mt-8">
        <button className="btn-primary mr-4">Primary Button</button>
        <button className="btn-secondary">Secondary Button</button>
      </div>
      
      <div className="mt-8">
        <div className="card p-6">
          <h3 className="text-lg font-semibold mb-2">Card Component</h3>
          <p className="text-gray-600">This is a test card using the card class.</p>
        </div>
      </div>
      
      <div className="mt-8">
        <input 
          type="text" 
          placeholder="Test input field" 
          className="input-field"
        />
      </div>
    </div>
  )
} 