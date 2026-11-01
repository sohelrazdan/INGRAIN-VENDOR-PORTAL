import React, { useState } from 'react';
import { Vendor, VendorStatus } from '../types';
import {
  X,
  Phone,
  User,
  MapPin,
  Calendar,
  FileCheck,
  Download,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  Package,
  Eye,
  CheckSquare,
  Square,
} from 'lucide-react';
import { DocumentPreviewModal } from './DocumentPreviewModal';

interface VendorDetailModalProps {
  vendor: Vendor | null;
  isOpen: boolean;
  onClose: () => void;
  onStatusChange: (vendorId: string, status: VendorStatus) => Promise<void>;
  onDeleteRequest: (vendor: Vendor) => void;
  onUsedByIngrainChange?: (vendorId: string, value: boolean) => Promise<void>;
}

export const VendorDetailModal: React.FC<VendorDetailModalProps> = ({
  vendor,
  isOpen,
  onClose,
  onStatusChange,
  onDeleteRequest,
  onUsedByIngrainChange,
}) => {
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  if (!isOpen || !vendor) return null;

  const handleUpdateStatus = async (status: VendorStatus) => {
    setIsUpdatingStatus(true);
    try {
      await onStatusChange(vendor.id, status);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const getStatusBadge = (status: VendorStatus) => {
    switch (status) {
      case 'Approved':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-800 border border-green-200">
            <CheckCircle className="w-3.5 h-3.5 text-green-600" />
            Approved
          </span>
        );
      case 'Rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200">
            <XCircle className="w-3.5 h-3.5 text-red-600" />
            Rejected
          </span>
        );
      case 'Pending Review':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            Pending Review
          </span>
        );
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#34383B]/70 backdrop-blur-xs animate-in fade-in duration-200">
        <div className="relative w-full max-w-4xl max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-[#34383B] text-white p-6 flex items-start justify-between gap-4 flex-shrink-0">
            <div>
              <div className="flex items-center gap-3 flex-wrap mb-1.5">
                <span className="font-mono text-xs font-bold bg-white/15 text-[#FF7900] px-2.5 py-0.5 rounded-md">
                  {vendor.id}
                </span>
                {getStatusBadge(vendor.status)}
                {vendor.usedByIngrain && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-500/20 text-[#FF7900] border border-[#FF7900]/40">
                    <CheckSquare className="w-3 h-3" />
                    Used by INGRAIN
                  </span>
                )}
              </div>
              <h2 className="text-2xl font-extrabold text-white tracking-tight">
                {vendor.companyName}
              </h2>
              <p className="text-xs text-gray-300 mt-1 flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-[#FF7900]" />
                Registered on{' '}
                {new Date(vendor.registrationDate).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 hover:text-white p-1 rounded-lg transition-colors flex-shrink-0"
              aria-label="Close"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="p-6 overflow-y-auto space-y-6 flex-1 divide-y divide-gray-100">
            {/* Quick Status Action Bar & Used by INGRAIN Toggle */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-600">
                  Status:
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    disabled={isUpdatingStatus || vendor.status === 'Approved'}
                    onClick={() => handleUpdateStatus('Approved')}
                    className="px-3 py-1 text-xs font-bold rounded-lg border border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white transition-colors disabled:opacity-40"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={isUpdatingStatus || vendor.status === 'Rejected'}
                    onClick={() => handleUpdateStatus('Rejected')}
                    className="px-3 py-1 text-xs font-bold rounded-lg border border-red-500 text-red-600 hover:bg-red-600 hover:text-white transition-colors disabled:opacity-40"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={isUpdatingStatus || vendor.status === 'Pending Review'}
                    onClick={() => handleUpdateStatus('Pending Review')}
                    className="px-3 py-1 text-xs font-bold rounded-lg border border-amber-500 text-amber-700 hover:bg-amber-600 hover:text-white transition-colors disabled:opacity-40"
                  >
                    Pending
                  </button>
                </div>
              </div>

              {/* Used by INGRAIN Before Checkbox inside Detail Profile */}
              {onUsedByIngrainChange && (
                <label className="flex items-center gap-2.5 cursor-pointer select-none bg-white px-3.5 py-1.5 rounded-lg border border-gray-300 hover:border-[#FF7900] transition-colors">
                  <input
                    type="checkbox"
                    checked={Boolean(vendor.usedByIngrain)}
                    onChange={(e) => onUsedByIngrainChange(vendor.id, e.target.checked)}
                    className="w-4 h-4 text-[#FF7900] rounded-sm focus:ring-[#FF7900] border-gray-300 cursor-pointer accent-[#FF7900]"
                  />
                  <span className="text-xs font-bold text-[#34383B]">
                    Used by INGRAIN Before
                  </span>
                </label>
              )}
            </div>

            {/* Company Details Grid */}
            <div className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-500 block mb-1">
                    Product Scope
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {vendor.productScopes?.map((scope) => (
                      <span
                        key={scope}
                        className="text-xs font-semibold px-2.5 py-1 bg-[#34383B]/5 border border-gray-200 text-[#34383B] rounded-md"
                      >
                        {scope}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-500 block mb-1">
                    Operating Regions
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {vendor.region?.map((reg) => (
                      <span
                        key={reg}
                        className="text-xs font-semibold px-2.5 py-1 bg-amber-50 border border-amber-200 text-amber-900 rounded-md"
                      >
                        {reg}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-500 block mb-1">
                    Office Address
                  </span>
                  <div className="flex items-start gap-2 text-sm text-[#34383B] bg-gray-50 p-3 rounded-lg border border-gray-200 whitespace-pre-line">
                    <MapPin className="w-4 h-4 text-[#FF7900] flex-shrink-0 mt-0.5" />
                    <span>{vendor.officeAddress}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-500 block mb-1">
                    Primary Contact Person
                  </span>
                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#34383B]">
                      <User className="w-4 h-4 text-[#FF7900]" />
                      <span>{vendor.contactPerson}</span>
                    </div>
                    {vendor.designation && (
                      <p className="text-xs text-gray-500 pl-6">
                        Designation: <strong className="text-gray-700">{vendor.designation}</strong>
                      </p>
                    )}
                    <div className="flex items-center gap-2 text-sm font-mono text-gray-700 pt-1 border-t border-gray-200">
                      <Phone className="w-4 h-4 text-[#FF7900]" />
                      <a
                        href={`tel:${vendor.mobileNumber}`}
                        className="hover:text-[#FF7900] hover:underline"
                      >
                        +91 {vendor.mobileNumber}
                      </a>
                    </div>
                  </div>
                </div>

                {/* Company Profile Attachment */}
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-500 block mb-1">
                    Company Profile / Product Catalogue
                  </span>
                  {vendor.attachment ? (
                    <div className="bg-gray-50 p-3.5 rounded-lg border border-gray-200 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileCheck className="w-5 h-5 text-[#FF7900] flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#34383B] truncate">
                            {vendor.attachment.fileName}
                          </p>
                          <p className="text-[11px] text-gray-500">
                            {(vendor.attachment.fileSize / (1024 * 1024)).toFixed(2)} MB
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => setIsPreviewOpen(true)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#34383B] hover:bg-[#25282a] text-white text-xs font-bold rounded-lg transition-colors shadow-xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Profile</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (vendor.attachment?.fileUrl) {
                              window.open(vendor.attachment.fileUrl, '_blank');
                            } else {
                              setIsPreviewOpen(true);
                            }
                          }}
                          className="p-1.5 text-gray-600 hover:text-[#FF7900] hover:bg-gray-200 rounded-lg transition-colors"
                          title="Download document"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400 italic bg-gray-50 p-3 rounded-lg border border-gray-200">
                      Not Uploaded
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Section: Registered Products */}
            <div className="pt-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-extrabold text-[#34383B] flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#FF7900]" />
                  <span>Registered Products ({vendor.products?.length || 0})</span>
                </h3>
              </div>

              {(!vendor.products || vendor.products.length === 0) ? (
                <p className="text-xs text-gray-500 italic bg-gray-50 p-4 rounded-lg">
                  No individual products registered for this vendor.
                </p>
              ) : (
                <div className="space-y-3">
                  {vendor.products.map((prod, idx) => (
                    <div
                      key={prod.id || idx}
                      className="p-4 rounded-xl border border-gray-200 bg-white hover:border-gray-300 transition-colors shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-[#34383B] text-white text-[10px] font-bold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <h4 className="text-sm font-extrabold text-[#34383B]">
                            {prod.name}
                          </h4>
                        </div>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#FF7900]/10 text-[#FF7900] border border-[#FF7900]/25">
                          {prod.category}
                        </span>
                      </div>

                      {prod.description ? (
                        <p className="text-xs text-gray-600 leading-relaxed pl-7 whitespace-pre-line">
                          {prod.description}
                        </p>
                      ) : (
                        <p className="text-xs text-gray-400 italic pl-7">
                          No additional specifications provided.
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between gap-3 flex-shrink-0">
            <button
              type="button"
              onClick={() => onDeleteRequest(vendor)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Registration</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 text-xs font-bold text-[#34383B] bg-white border border-gray-300 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Embedded Document Preview Modal */}
      {vendor.attachment && (
        <DocumentPreviewModal
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          attachment={vendor.attachment}
          vendorName={vendor.companyName}
        />
      )}
    </>
  );
};
