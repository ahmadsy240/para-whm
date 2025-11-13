import React from 'react';
import { Package, Mail, Phone, MapPin } from 'lucide-react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-blue-600 rounded-lg flex items-center justify-center">
                <Package className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold">Para-CareWMS</span>
            </div>
            <p className="text-gray-300 mb-4 max-w-md">
              Comprehensive pharmaceutical warehouse management system designed to streamline operations, 
              improve efficiency, and ensure seamless distribution across multiple locations.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-gray-300">
              <li><a href="/warehouses" className="hover:text-green-400 transition-colors">Warehouses</a></li>
              <li><a href="/pharmacy" className="hover:text-green-400 transition-colors">Pharmacy Portal</a></li>
              <li><a href="/delivery" className="hover:text-green-400 transition-colors">Delivery</a></li>
              <li><a href="/admin" className="hover:text-green-400 transition-colors">Admin Panel</a></li>
            </ul>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-4">Contact Info</h3>
            <div className="space-y-2 text-gray-300">
              <div className="flex items-center space-x-2">
                <Mail className="w-4 h-4" />
                <span>info@Para-CareWMS.com</span>
              </div>
              <div className="flex items-center space-x-2">
                <Phone className="w-4 h-4" />
                <span>+1 (555) 123-4567</span>
              </div>
              <div className="flex items-center space-x-2">
                <MapPin className="w-4 h-4" />
                <span>123 Pharma Street, Medical District</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-8 pt-8 flex flex-col sm:flex-row justify-between items-center">
          <p className="text-gray-400 text-sm">
            © 2025 Para-CareWMS. All rights reserved.
          </p>
          <p className="text-gray-400 text-sm mt-2 sm:mt-0">
            Built with ❤️ by <a rel="nofollow" target="_blank" href="https://meku.dev" className="text-green-400 hover:text-green-300">Meku.dev</a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;