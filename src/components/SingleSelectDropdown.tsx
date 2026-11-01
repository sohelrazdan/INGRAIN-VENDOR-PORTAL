import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search } from 'lucide-react';

interface SingleSelectDropdownProps {
  label: string;
  options: readonly string[] | string[];
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  error?: string;
  required?: boolean;
}

export const SingleSelectDropdown: React.FC<SingleSelectDropdownProps> = ({
  label,
  options,
  value,
  onChange,
  placeholder = 'Select an option...',
  error,
  required = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = options.filter((opt) =>
    opt.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full" ref={dropdownRef}>
      <label className="block text-sm font-semibold text-[#34383B] mb-1.5">
        {label} {required && <span className="text-[#FF7900]">*</span>}
      </label>

      {/* Trigger */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={`h-[44px] w-full bg-white border rounded-lg px-3 py-2 cursor-pointer transition-all flex items-center justify-between gap-2 shadow-xs ${
          error
            ? 'border-red-400 focus-within:ring-2 focus-within:ring-red-200'
            : isOpen
            ? 'border-[#FF7900] ring-2 ring-[#FF7900]/20'
            : 'border-gray-300 hover:border-gray-400'
        }`}
      >
        <span className={`text-sm truncate ${value ? 'text-[#34383B] font-medium' : 'text-gray-400'}`}>
          {value || placeholder}
        </span>

        <ChevronDown
          className={`w-4 h-4 text-gray-500 transition-transform duration-200 flex-shrink-0 ${
            isOpen ? 'rotate-180 text-[#FF7900]' : ''
          }`}
        />
      </div>

      {/* Dropdown panel */}
      {isOpen && (
        <div className="relative z-30">
          <div className="absolute top-1 left-0 w-full bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden py-1.5 animate-in fade-in-50 duration-150">
            {/* Search input */}
            <div className="px-2.5 pb-2 pt-1 border-b border-gray-100">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full text-xs pl-8 pr-3 py-1.5 border border-gray-200 rounded-md focus:outline-hidden focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900]"
                  autoFocus
                />
              </div>
            </div>

            {/* List */}
            <div className="max-h-52 overflow-y-auto py-1">
              {filteredOptions.length === 0 ? (
                <div className="px-3 py-3 text-xs text-gray-400 text-center">
                  No matching category found
                </div>
              ) : (
                filteredOptions.map((opt) => {
                  const isSelected = value === opt;
                  return (
                    <div
                      key={opt}
                      onClick={(e) => {
                        e.stopPropagation();
                        onChange(opt);
                        setIsOpen(false);
                      }}
                      className={`px-3 py-2 text-sm cursor-pointer transition-colors flex items-center justify-between ${
                        isSelected
                          ? 'bg-[#FF7900]/10 text-[#FF7900] font-semibold'
                          : 'text-[#34383B] hover:bg-gray-50'
                      }`}
                    >
                      <span>{opt}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {error && <p className="mt-1 text-xs text-red-600 font-medium">{error}</p>}
    </div>
  );
};
