import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, X, Search } from 'lucide-react';

interface MultiSelectDropdownProps {
  label: string;
  options: readonly string[] | string[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  error?: string;
  required?: boolean;
  onOtherChange?: (val: string) => void;
  otherValue?: string;
  allowOther?: boolean;
}

export const MultiSelectDropdown: React.FC<MultiSelectDropdownProps> = ({
  label,
  options,
  selectedValues,
  onChange,
  placeholder = 'Select options...',
  error,
  required = false,
  onOtherChange,
  otherValue = '',
  allowOther = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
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

  const toggleOption = (option: string) => {
    if (selectedValues.includes(option)) {
      onChange(selectedValues.filter((v) => v !== option));
    } else {
      onChange([...selectedValues, option]);
    }
  };

  const removeTag = (option: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(selectedValues.filter((v) => v !== option));
  };

  const isOtherSelected = selectedValues.includes('Other');

  return (
    <div className="w-full" ref={dropdownRef}>
      <label className="block text-sm font-semibold text-[#34383B] mb-1.5">
        {label} {required && <span className="text-[#FF7900]">*</span>}
      </label>

      {/* Main trigger container */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={`min-h-[46px] w-full bg-white border rounded-lg px-3 py-2 cursor-pointer transition-all flex items-center justify-between gap-2 shadow-xs ${
          error
            ? 'border-red-400 focus-within:ring-2 focus-within:ring-red-200'
            : isOpen
            ? 'border-[#FF7900] ring-2 ring-[#FF7900]/20'
            : 'border-gray-300 hover:border-gray-400'
        }`}
      >
        <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
          {selectedValues.length === 0 ? (
            <span className="text-gray-400 text-sm select-none">{placeholder}</span>
          ) : (
            selectedValues.map((value) => (
              <span
                key={value}
                className="inline-flex items-center gap-1 bg-[#34383B]/5 text-[#34383B] border border-gray-200 text-xs font-medium px-2.5 py-1 rounded-md transition-all hover:bg-[#FF7900]/10 hover:border-[#FF7900]/30 hover:text-[#34383B]"
              >
                <span>{value}</span>
                <button
                  type="button"
                  onClick={(e) => removeTag(value, e)}
                  className="text-gray-400 hover:text-[#FF7900] focus:outline-hidden p-0.5 rounded-xs transition-colors"
                  aria-label={`Remove ${value}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))
          )}
        </div>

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
            {/* Search Input inside dropdown */}
            <div className="px-2.5 pb-2 pt-1 border-b border-gray-100">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full text-xs pl-8 pr-3 py-1.5 border border-gray-200 rounded-md focus:outline-hidden focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900]"
                  autoFocus
                />
              </div>
            </div>

            {/* Options list without checkboxes or tick marks */}
            <div className="max-h-56 overflow-y-auto py-1 divide-y divide-gray-50">
              {filteredOptions.length === 0 ? (
                <div className="px-3 py-3 text-xs text-gray-400 text-center">
                  No matching options found
                </div>
              ) : (
                filteredOptions.map((opt) => {
                  const isSelected = selectedValues.includes(opt);
                  return (
                    <div
                      key={opt}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleOption(opt);
                      }}
                      className={`px-3 py-2 text-sm cursor-pointer transition-colors flex items-center justify-between ${
                        isSelected
                          ? 'bg-[#FF7900]/10 text-[#FF7900] font-semibold'
                          : 'text-[#34383B] hover:bg-gray-50'
                      }`}
                    >
                      <span>{opt}</span>
                      {isSelected && (
                        <span className="text-xs bg-[#FF7900] text-white px-2 py-0.5 rounded-sm font-medium">
                          Selected
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* If "Other" is selected and allowed, display input for Other scope */}
      {allowOther && isOtherSelected && (
        <div className="mt-2.5 animate-in fade-in duration-200">
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Please specify other:
          </label>
          <input
            type="text"
            value={otherValue}
            onChange={(e) => onOtherChange && onOtherChange(e.target.value)}
            placeholder="Specify details..."
            className="w-full text-sm px-3 py-2 border border-gray-300 rounded-lg focus:outline-hidden focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900]"
          />
        </div>
      )}

      {error && <p className="mt-1 text-xs text-red-600 font-medium">{error}</p>}
    </div>
  );
};
