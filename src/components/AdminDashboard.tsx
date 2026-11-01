import React, { useState, useEffect, useMemo } from 'react';
import { Vendor, VendorStatus, PRODUCT_SCOPE_OPTIONS, REGION_OPTIONS, VendorAttachment } from '../types';
import { VendorDetailModal } from './VendorDetailModal';
import { ConfirmModal } from './ConfirmModal';
import { DocumentPreviewModal } from './DocumentPreviewModal';
import {
  Layers,
  Package,
  Search,
  Download,
  Filter,
  Trash2,
  RefreshCw,
  FileSpreadsheet,
  AlertCircle,
  FileText,
  CheckSquare,
} from 'lucide-react';

interface AdminDashboardProps {
  authToken: string;
  onLogout: () => void;
  onBackToPortal: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  authToken,
  onLogout,
  onBackToPortal,
}) => {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters State
  const [searchCompanyName, setSearchCompanyName] = useState('');
  const [searchProductName, setSearchProductName] = useState('');
  const [filterScope, setFilterScope] = useState('');
  const [filterRegion, setFilterRegion] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterUsedByIngrain, setFilterUsedByIngrain] = useState('');

  // Modals & Confirmation States
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [vendorToDelete, setVendorToDelete] = useState<Vendor | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    attachment: VendorAttachment;
    vendorName: string;
  } | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Fetch Vendors from server
  const fetchVendors = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/vendors', {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      if (response.status === 401) {
        onLogout();
        return;
      }

      if (!response.ok) {
        throw new Error('Failed to retrieve vendor registrations');
      }

      const data = await response.json();
      setVendors(data);
    } catch (err: any) {
      setError(err.message || 'Error loading dashboard records');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVendors();
  }, [authToken]);

  // Handle Status Update
  const handleStatusUpdate = async (vendorId: string, status: VendorStatus) => {
    try {
      const response = await fetch(`/api/vendors/${vendorId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        throw new Error('Failed to update status');
      }

      setVendors((prev) =>
        prev.map((v) => (v.id === vendorId ? { ...v, status } : v))
      );

      if (selectedVendor && selectedVendor.id === vendorId) {
        setSelectedVendor((prev) => (prev ? { ...prev, status } : null));
      }
    } catch (err: any) {
      alert(`Error updating status: ${err.message}`);
    }
  };

  // Handle Used By INGRAIN Before Checkbox Toggle
  const handleToggleUsedByIngrain = async (vendorId: string, currentVal: boolean, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const newVal = !currentVal;

    // Optimistic update
    setVendors((prev) =>
      prev.map((v) => (v.id === vendorId ? { ...v, usedByIngrain: newVal } : v))
    );
    if (selectedVendor && selectedVendor.id === vendorId) {
      setSelectedVendor((prev) => (prev ? { ...prev, usedByIngrain: newVal } : null));
    }

    try {
      const response = await fetch(`/api/vendors/${vendorId}/used-by-ingrain`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ usedByIngrain: newVal }),
      });

      if (!response.ok) {
        throw new Error('Failed to update Used by INGRAIN Before');
      }
    } catch (err: any) {
      // Revert on error
      setVendors((prev) =>
        prev.map((v) => (v.id === vendorId ? { ...v, usedByIngrain: currentVal } : v))
      );
      if (selectedVendor && selectedVendor.id === vendorId) {
        setSelectedVendor((prev) => (prev ? { ...prev, usedByIngrain: currentVal } : null));
      }
      alert(`Error updating Used by INGRAIN Before: ${err.message}`);
    }
  };

  // Handle Delete Vendor
  const handleDeleteConfirm = async () => {
    if (!vendorToDelete) return;

    try {
      const response = await fetch(`/api/vendors/${vendorToDelete.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to delete vendor');
      }

      setVendors((prev) => prev.filter((v) => v.id !== vendorToDelete.id));
      if (selectedVendor?.id === vendorToDelete.id) {
        setIsDetailOpen(false);
        setSelectedVendor(null);
      }
      setVendorToDelete(null);
    } catch (err: any) {
      alert(`Error deleting vendor: ${err.message}`);
    }
  };

  // Handle Export to Excel (.xlsx)
  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const response = await fetch('/api/admin/export', {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to export Excel file');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `INGRAIN_Vendors_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err: any) {
      alert(`Export error: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  // Filtering Logic
  const filteredVendors = useMemo(() => {
    return vendors.filter((v) => {
      // Company Name search
      if (
        searchCompanyName.trim() &&
        !v.companyName.toLowerCase().includes(searchCompanyName.trim().toLowerCase()) &&
        !v.id.toLowerCase().includes(searchCompanyName.trim().toLowerCase())
      ) {
        return false;
      }

      // Product Name search
      if (searchProductName.trim()) {
        const query = searchProductName.trim().toLowerCase();
        const hasMatchingProduct = v.products?.some(
          (p) =>
            p.name.toLowerCase().includes(query) ||
            p.description?.toLowerCase().includes(query) ||
            p.category.toLowerCase().includes(query)
        );
        if (!hasMatchingProduct) return false;
      }

      // Product Scope filter
      if (filterScope) {
        const hasScope = v.productScopes?.some((s) =>
          s.toLowerCase().includes(filterScope.toLowerCase())
        );
        if (!hasScope) return false;
      }

      // Region filter
      if (filterRegion) {
        const hasReg = v.region?.some((r) =>
          r.toLowerCase().includes(filterRegion.toLowerCase())
        );
        if (!hasReg) return false;
      }

      // Status filter
      if (filterStatus && v.status !== filterStatus) {
        return false;
      }

      // Used by INGRAIN Before filter
      if (filterUsedByIngrain === 'yes' && !v.usedByIngrain) {
        return false;
      }
      if (filterUsedByIngrain === 'no' && v.usedByIngrain) {
        return false;
      }

      return true;
    });
  }, [vendors, searchCompanyName, searchProductName, filterScope, filterRegion, filterStatus, filterUsedByIngrain]);

  const clearFilters = () => {
    setSearchCompanyName('');
    setSearchProductName('');
    setFilterScope('');
    setFilterRegion('');
    setFilterStatus('');
    setFilterUsedByIngrain('');
  };

  const hasActiveFilters =
    searchCompanyName ||
    searchProductName ||
    filterScope ||
    filterRegion ||
    filterStatus ||
    filterUsedByIngrain;

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Top Title Banner */}
      <div className="bg-white rounded-2xl shadow-xs border border-gray-200/90 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#34383B] text-white text-xs font-bold uppercase tracking-wider mb-2">
            <span className="w-2 h-2 rounded-full bg-[#FF7900] animate-pulse" />
            Executive Administration
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#34383B] tracking-tight">
            INGRAIN – Vendor Management Dashboard
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Review vendor registrations, search product scopes, evaluate specifications, and export master data.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={fetchVendors}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-gray-100 hover:bg-gray-200/80 text-[#34383B] text-xs font-bold rounded-lg transition-colors cursor-pointer"
            title="Refresh vendor records"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-[#FF7900]' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={isExporting || vendors.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-all shadow-xs disabled:opacity-50 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{isExporting ? 'Exporting...' : 'Export to Excel'}</span>
          </button>
        </div>
      </div>

      {/* SEARCH & FILTERS BAR */}
      <div className="bg-white rounded-xl shadow-xs border border-gray-200/90 p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 flex-wrap gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#34383B]">
            <Filter className="w-4 h-4 text-[#FF7900]" />
            <span>Search & Filter Controls</span>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-[#FF7900] hover:text-[#e66d00] underline cursor-pointer"
            >
              Clear All Filters ({filteredVendors.length} of {vendors.length} matching)
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
          {/* Search by Vendor / Company Name */}
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchCompanyName}
              onChange={(e) => setSearchCompanyName(e.target.value)}
              placeholder="Company Name / ID..."
              className="w-full text-xs pl-9 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-hidden focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900]"
            />
          </div>

          {/* Search by Product Name */}
          <div className="relative">
            <Package className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchProductName}
              onChange={(e) => setSearchProductName(e.target.value)}
              placeholder="Product Name / Spec..."
              className="w-full text-xs pl-9 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-hidden focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900]"
            />
          </div>

          {/* Filter by Product Scope Dropdown */}
          <div>
            <select
              value={filterScope}
              onChange={(e) => setFilterScope(e.target.value)}
              className="w-full text-xs px-3 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-hidden focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] text-[#34383B]"
            >
              <option value="">All Product Scopes</option>
              {PRODUCT_SCOPE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {/* Filter by Region Dropdown */}
          <div>
            <select
              value={filterRegion}
              onChange={(e) => setFilterRegion(e.target.value)}
              className="w-full text-xs px-3 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-hidden focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] text-[#34383B]"
            >
              <option value="">All Regions</option>
              {REGION_OPTIONS.map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </select>
          </div>

          {/* Filter by Status Dropdown */}
          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full text-xs px-3 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-hidden focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] text-[#34383B]"
            >
              <option value="">All Statuses</option>
              <option value="Pending Review">Pending Review</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          {/* Filter by Used by INGRAIN Before Dropdown */}
          <div>
            <select
              value={filterUsedByIngrain}
              onChange={(e) => setFilterUsedByIngrain(e.target.value)}
              className="w-full text-xs px-3 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-hidden focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] text-[#34383B]"
            >
              <option value="">Used by INGRAIN: All</option>
              <option value="yes">Yes - Used Before</option>
              <option value="no">No - Not Marked</option>
            </select>
          </div>
        </div>
      </div>

      {/* VENDOR MASTER TABLE */}
      <div className="bg-white rounded-xl shadow-xs border border-gray-200 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between gap-4 flex-wrap bg-[#FBFBFC]">
          <div>
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#34383B]">
              Vendor Master Table
            </h3>
            <p className="text-xs text-gray-500">
              Showing {filteredVendors.length} of {vendors.length} vendor registrations • Click any row to view complete vendor details
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="p-16 text-center">
            <div className="w-8 h-8 border-3 border-[#FF7900] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs font-semibold text-gray-500">Loading vendor registrations...</p>
          </div>
        ) : error ? (
          <div className="p-12 text-center text-red-600">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 text-red-500" />
            <p className="text-sm font-semibold">{error}</p>
          </div>
        ) : filteredVendors.length === 0 ? (
          <div className="p-16 text-center text-gray-500">
            <Layers className="w-10 h-10 mx-auto mb-3 text-gray-300" />
            <h4 className="text-sm font-bold text-[#34383B] mb-1">No vendor registrations found</h4>
            <p className="text-xs text-gray-400 max-w-sm mx-auto">
              {hasActiveFilters
                ? 'Try adjusting your search query or filters to find what you are looking for.'
                : 'No vendors have submitted registrations yet.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 px-3.5 py-1.5 text-xs font-bold text-[#FF7900] border border-[#FF7900] rounded-lg hover:bg-[#FF7900] hover:text-white transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#34383B] text-white uppercase text-[11px] tracking-wider font-bold">
                  <th className="py-3 px-3 whitespace-nowrap">Vendor / Company Name</th>
                  <th className="py-3 px-3 whitespace-nowrap">Product Scope</th>
                  <th className="py-3 px-3 whitespace-nowrap">Region</th>
                  <th className="py-3 px-3 whitespace-nowrap">Address</th>
                  <th className="py-3 px-3 whitespace-nowrap">Contact Person</th>
                  <th className="py-3 px-3 whitespace-nowrap">Designation</th>
                  <th className="py-3 px-3 whitespace-nowrap text-center">Company Profile</th>
                  <th className="py-3 px-3 whitespace-nowrap text-center">Used by INGRAIN Before</th>
                  <th className="py-3 px-3 whitespace-nowrap text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredVendors.map((vendor) => {
                  return (
                    <tr
                      key={vendor.id}
                      onClick={() => {
                        setSelectedVendor(vendor);
                        setIsDetailOpen(true);
                      }}
                      className="hover:bg-amber-50/40 transition-colors group cursor-pointer"
                      title="Click anywhere to view full registration details"
                    >
                      {/* 1. Vendor / Company Name (with Registration ID) */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-extrabold text-[#34383B] group-hover:text-[#FF7900] transition-colors">
                            {vendor.companyName}
                          </span>
                          <span className="font-mono text-[10px] text-gray-400 mt-0.5">
                            {vendor.id}
                          </span>
                        </div>
                      </td>

                      {/* 2. Product Scope */}
                      <td className="py-3 px-3 min-w-[160px]">
                        <div className="flex flex-wrap gap-1">
                          {vendor.productScopes?.slice(0, 2).map((scope) => (
                            <span
                              key={scope}
                              className="text-[10px] font-semibold px-2 py-0.5 bg-gray-100 text-gray-700 rounded-sm"
                            >
                              {scope}
                            </span>
                          ))}
                          {vendor.productScopes && vendor.productScopes.length > 2 && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 bg-gray-200 text-gray-600 rounded-sm">
                              +{vendor.productScopes.length - 2}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 3. Region */}
                      <td className="py-3 px-3 min-w-[120px]">
                        <div className="flex flex-wrap gap-1">
                          {vendor.region?.map((reg) => (
                            <span
                              key={reg}
                              className="text-[10px] font-semibold px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200/60 rounded-sm"
                            >
                              {reg}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* 4. Address */}
                      <td className="py-3 px-3 max-w-[200px] truncate text-gray-600" title={vendor.officeAddress}>
                        {vendor.officeAddress}
                      </td>

                      {/* 5. Contact Person (Name + Mobile Number) */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-bold text-[#34383B] leading-tight">
                            {vendor.contactPerson}
                          </span>
                          {vendor.mobileNumber && (
                            <span className="text-[11px] font-mono text-gray-500 mt-0.5">
                              +91 {vendor.mobileNumber}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 6. Designation */}
                      <td className="py-3 px-3 text-gray-500 whitespace-nowrap">
                        {vendor.designation || '—'}
                      </td>

                      {/* 7. Company Profile – Direct View & Download */}
                      <td className="py-3 px-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        {vendor.attachment ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPreviewDoc({
                                  attachment: vendor.attachment!,
                                  vendorName: vendor.companyName,
                                });
                              }}
                              className="text-[11px] font-bold text-[#FF7900] hover:text-[#e66d00] underline hover:underline cursor-pointer"
                            >
                              View Profile
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (vendor.attachment?.fileUrl) {
                                  const a = document.createElement('a');
                                  a.href = vendor.attachment.fileUrl;
                                  a.download = vendor.attachment.fileName;
                                  document.body.appendChild(a);
                                  a.click();
                                  document.body.removeChild(a);
                                } else {
                                  setPreviewDoc({
                                    attachment: vendor.attachment!,
                                    vendorName: vendor.companyName,
                                  });
                                }
                              }}
                              className="p-1 text-gray-400 hover:text-[#34383B] rounded-sm transition-colors cursor-pointer"
                              title="Download document"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-gray-400 text-xs italic">Not Uploaded</span>
                        )}
                      </td>

                      {/* 8. Used by INGRAIN Before Checkbox */}
                      <td className="py-3 px-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <label className="inline-flex items-center justify-center cursor-pointer p-1 rounded-md hover:bg-gray-100 transition-colors">
                          <input
                            type="checkbox"
                            checked={Boolean(vendor.usedByIngrain)}
                            onChange={(e) => handleToggleUsedByIngrain(vendor.id, Boolean(vendor.usedByIngrain))}
                            onClick={(e) => e.stopPropagation()}
                            className="w-4 h-4 text-[#FF7900] rounded-sm focus:ring-[#FF7900] border-gray-300 cursor-pointer accent-[#FF7900]"
                            title={vendor.usedByIngrain ? 'Previously used by INGRAIN (Click to unmark)' : 'Not previously used (Click to mark)'}
                          />
                        </label>
                      </td>

                      {/* 9. Actions: Vertically Arranged Approve & Reject Buttons + Delete */}
                      <td className="py-2.5 px-3 whitespace-nowrap text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-2">
                          {/* Vertical Rectangular Buttons Stack */}
                          <div className="flex flex-col gap-1 w-22">
                            {/* Top Button: APPROVE / APPROVED */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (vendor.status !== 'Approved') {
                                  handleStatusUpdate(vendor.id, 'Approved');
                                }
                              }}
                              className={`w-full py-1 text-[10px] font-bold uppercase tracking-wider rounded-xs transition-colors cursor-pointer border ${
                                vendor.status === 'Approved'
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                  : 'border-emerald-600 text-emerald-700 bg-white hover:bg-emerald-600 hover:text-white'
                              }`}
                              title={vendor.status === 'Approved' ? 'Vendor is Approved' : 'Click to Approve Vendor'}
                            >
                              {vendor.status === 'Approved' ? 'APPROVED' : 'APPROVE'}
                            </button>

                            {/* Bottom Button: REJECT / REJECTED */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (vendor.status !== 'Rejected') {
                                  handleStatusUpdate(vendor.id, 'Rejected');
                                }
                              }}
                              className={`w-full py-1 text-[10px] font-bold uppercase tracking-wider rounded-xs transition-colors cursor-pointer border ${
                                vendor.status === 'Rejected'
                                  ? 'bg-red-600 text-white border-red-600 shadow-xs'
                                  : 'border-red-500 text-red-600 bg-white hover:bg-red-600 hover:text-white'
                              }`}
                              title={vendor.status === 'Rejected' ? 'Vendor is Rejected' : 'Click to Reject Vendor'}
                            >
                              {vendor.status === 'Rejected' ? 'REJECTED' : 'REJECT'}
                            </button>
                          </div>

                          {/* Delete Button */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setVendorToDelete(vendor);
                            }}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                            title="Delete Vendor Record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Full Vendor Detail Modal */}
      <VendorDetailModal
        vendor={selectedVendor}
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedVendor(null);
        }}
        onStatusChange={handleStatusUpdate}
        onDeleteRequest={(v) => {
          setIsDetailOpen(false);
          setVendorToDelete(v);
        }}
        onUsedByIngrainChange={async (id, val) => {
          await handleToggleUsedByIngrain(id, !val);
        }}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!vendorToDelete}
        title="Delete Vendor Registration?"
        message={`Are you sure you want to permanently delete "${vendorToDelete?.companyName}" (${vendorToDelete?.id}) and all their linked products? This action cannot be undone.`}
        confirmLabel="Yes, Delete Record"
        cancelLabel="Cancel"
        isDangerous={true}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setVendorToDelete(null)}
      />

      {/* Direct Company Profile Document Preview Modal */}
      {previewDoc && (
        <DocumentPreviewModal
          isOpen={!!previewDoc}
          onClose={() => setPreviewDoc(null)}
          attachment={previewDoc.attachment}
          vendorName={previewDoc.vendorName}
        />
      )}
    </div>
  );
};
